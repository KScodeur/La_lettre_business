import { Router } from 'express';
import { z } from 'zod';
import type { Ad, AffiliateOffer, Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { config } from '../config.js';
import { createNewsletterQueue, NEWSLETTER_JOB_NAME } from '../queues/newsletterQueue.js';
import { buildNewsletterHtml, type NewsletterJobWithItems } from '../services/newsletterService.js';
import { sendNewsletterToSubscribers } from '../services/emailService.js';
import { selectAffiliateOffers, isAdActive } from '../services/newsletterSelection.js';
import { listSavedNewsletters, getNewsletterHtml } from '../services/newsletterFileService.js';

export const newslettersRouter = Router();

type NewsletterPreviewItem =
  | { type: 'CLIENT'; ad: Ad }
  | { type: 'AFFILIATE'; affiliate: AffiliateOffer };

type NewsletterJobItem =
  | { type: 'CLIENT'; adId: string }
  | { type: 'AFFILIATE'; affiliateId: string };

const createClientPreviewItem = (ad: Ad): NewsletterPreviewItem => ({ type: 'CLIENT', ad });
const createAffiliatePreviewItem = (affiliate: AffiliateOffer): NewsletterPreviewItem => ({
  type: 'AFFILIATE',
  affiliate,
});

const resolveMaxNewsletterSlots = () => config.NEWSLETTER_MAX_SLOTS ?? 10;

newslettersRouter.get('/configs', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const configs = await prisma.newsletterConfig.findMany({ orderBy: { country: 'asc' } });
    return res.json(configs);
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.patch('/configs/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z
      .object({
        frequency: z.string().optional(),
        day: z.string().nullable().optional(),
        time: z.string().optional(),
        timezone: z.string().optional(),
        active: z.boolean().optional(),
      })
      .parse(req.body);
    const config = await prisma.newsletterConfig.update({
      where: { id: req.params.id },
      data: payload,
    });
    return res.json(config);
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.post('/preview', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z
      .object({
        departmentCode: z.string().min(2),
        country: z.string().min(2),
      })
      .parse(req.body);

    const maxSlots = resolveMaxNewsletterSlots();
    const ads = await prisma.ad.findMany({
      where: {
        status: { in: ['PUBLISHED', 'SCHEDULED'] },
        country: payload.country,
        department: { contains: payload.departmentCode },
      },
      take: maxSlots,
      orderBy: [
        { isPremium: 'desc' }, // Premium en premier
        { createdAt: 'desc' }, // Puis plus récents
      ],
    });

    // Filtrer les annonces actives (vérifier les dates)
    const activeAds = ads.filter(isAdActive);

    const items: NewsletterPreviewItem[] = activeAds.map(createClientPreviewItem);
    if (items.length < maxSlots) {
      const affiliates = await selectAffiliateOffers(
        payload.country,
        payload.departmentCode,
        maxSlots - items.length,
        false,
      );
      affiliates.forEach((offer) => items.push(createAffiliatePreviewItem(offer)));
    }

    return res.json(items);
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.post('/preview-html', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z
      .object({
        departmentCode: z.string().min(2),
        country: z.string().min(2),
      })
      .parse(req.body);

    const maxSlots = resolveMaxNewsletterSlots();
    const ads = await prisma.ad.findMany({
      where: {
        status: { in: ['PUBLISHED', 'SCHEDULED'] },
        country: payload.country,
        department: { contains: payload.departmentCode },
      },
      take: maxSlots,
      orderBy: [
        { isPremium: 'desc' }, // Premium en premier
        { createdAt: 'desc' }, // Puis plus récents
      ],
    });

    // Filtrer les annonces actives (vérifier les dates)
    const activeAds = ads.filter(isAdActive);

    const items = activeAds.map(createClientPreviewItem);
    if (items.length < maxSlots) {
      const affiliates = await selectAffiliateOffers(
        payload.country,
        payload.departmentCode,
        maxSlots - items.length,
        false,
      );
      affiliates.forEach((offer) => items.push(createAffiliatePreviewItem(offer)));
    }

    const html = await buildNewsletterHtml({
      id: 'preview',
      configId: 'preview',
      scheduledAt: new Date(),
      sentAt: null,
      status: 'PREVIEW',
      createdAt: new Date(),
      config: { country: payload.country },
      items,
    } as NewsletterJobWithItems);

    return res.json({ html });
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.get('/:id/html', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const subscriberId =
      typeof req.query.subscriberId === 'string' ? req.query.subscriberId : undefined;

    const job = await prisma.newsletterJob.findUnique({
      where: { id: req.params.id },
      include: {
        config: true,
        items: { include: { ad: true, affiliate: true } },
      },
    });

    if (!job) {
      return res.status(404).json({ message: 'Newsletter job not found' });
    }

    const html = await buildNewsletterHtml(job as NewsletterJobWithItems, subscriberId);
    return res.json({ html });
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.post('/send', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z
      .object({
        departmentCode: z.string().min(2),
        country: z.string().min(2),
      })
      .parse(req.body);

    const newsletterConfig = await prisma.newsletterConfig.findUnique({
      where: { country: payload.country },
    });
    if (!newsletterConfig) {
      return res.status(404).json({ message: 'Config not found' });
    }

    const maxSlots = resolveMaxNewsletterSlots();
    const ads = await prisma.ad.findMany({
      where: {
        status: { in: ['PUBLISHED', 'SCHEDULED'] },
        country: payload.country,
        department: { contains: payload.departmentCode },
      },
      take: maxSlots,
      orderBy: [
        { isPremium: 'desc' }, // Premium en premier
        { createdAt: 'desc' }, // Puis plus récents
      ],
    });

    const activeAds = ads.filter(isAdActive);
    const items: NewsletterJobItem[] = activeAds.map((ad) => ({
      type: 'CLIENT' as const,
      adId: ad.id,
    }));

    if (items.length < maxSlots) {
      const affiliates = await selectAffiliateOffers(
        payload.country,
        payload.departmentCode,
        maxSlots - items.length,
        true,
      );
      affiliates.forEach((offer) =>
        items.push({ type: 'AFFILIATE' as const, affiliateId: offer.id }),
      );
    }

    const job = await prisma.newsletterJob.create({
      data: {
        configId: newsletterConfig.id,
        scheduledAt: new Date(),
        status: 'QUEUED',
        items: {
          create: items.map((item, index) => ({
            type: item.type,
            adId: 'adId' in item ? item.adId : undefined,
            affiliateId: 'affiliateId' in item ? item.affiliateId : undefined,
            position: index + 1,
          })),
        },
      },
      include: { items: { include: { ad: true, affiliate: true } }, config: true },
    });

    if (config.REDIS_URL) {
      const { queue, connection } = createNewsletterQueue();
      await queue.add(NEWSLETTER_JOB_NAME, { jobId: job.id });
      await connection.quit();
      return res.status(202).json({ message: 'Newsletter queued', jobId: job.id });
    }

    await prisma.newsletterJob.update({
      where: { id: job.id },
      data: { status: 'SENDING' },
    });
    await sendNewsletterToSubscribers(job as NewsletterJobWithItems);
    await prisma.newsletterJob.update({
      where: { id: job.id },
      data: { status: 'SENT', sentAt: new Date() },
    });

    return res.status(201).json({ message: 'Newsletter sent', jobId: job.id });
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.get('/jobs', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { country, department, status } = req.query;

    const where: Prisma.NewsletterJobWhereInput = {};

    if (country) {
      where.country = country;
    }

    if (department) {
      where.departmentCode = department;
    }

    if (status) {
      where.status = status;
    }

    const jobs = await prisma.newsletterJob.findMany({
      where,
      include: { items: true, config: true },
      orderBy: { scheduledAt: 'desc' },
    });
    return res.json(jobs);
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.get('/jobs/:id/html', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const job = await prisma.newsletterJob.findUnique({
      where: { id: req.params.id },
      include: { items: { include: { ad: true, affiliate: true } }, config: true },
    });

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Si le HTML est déjà généré, le retourner
    if (job.generatedHtml && job.htmlGeneratedAt) {
      return res.json({
        html: job.generatedHtml,
        generatedAt: job.htmlGeneratedAt,
        isCached: true,
      });
    }

    // Sinon, générer le HTML
    const html = await buildNewsletterHtml(job as NewsletterJobWithItems);

    // Sauvegarder le HTML généré
    await prisma.newsletterJob.update({
      where: { id: req.params.id },
      data: {
        generatedHtml: html,
        htmlGeneratedAt: new Date(),
      },
    });

    return res.json({
      html,
      generatedAt: new Date(),
      isCached: false,
    });
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.get('/jobs/:id/export', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const job = await prisma.newsletterJob.findUnique({
      where: { id: req.params.id },
      include: { items: { include: { ad: true, affiliate: true } }, config: true },
    });

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Générer ou récupérer le HTML
    let html = job.generatedHtml;
    if (!html) {
      html = await buildNewsletterHtml(job as NewsletterJobWithItems);

      // Sauvegarder le HTML généré
      await prisma.newsletterJob.update({
        where: { id: req.params.id },
        data: {
          generatedHtml: html,
          htmlGeneratedAt: new Date(),
        },
      });
    }

    // Envoyer le fichier HTML
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="newsletter-${job.country}-${job.departmentCode || 'all'}-${job.scheduledAt.toISOString().split('T')[0]}.html"`,
    );
    return res.send(html);
  } catch (error) {
    return next(error);
  }
});

// =============================================================================
// ENDPOINTS POUR LES FICHIERS HTML SAUVEGARDÉS
// =============================================================================

/**
 * Liste toutes les newsletters sauvegardées pour un pays et une date
 * GET /api/newsletters/saved?country=France&date=2026-01-29
 */
newslettersRouter.get('/saved', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { country, date } = req.query;

    if (!country || typeof country !== 'string') {
      return res.status(400).json({ message: 'Country parameter is required' });
    }

    const searchDate = date ? new Date(date as string) : undefined;

    const newsletters = await listSavedNewsletters(country, searchDate);

    return res.json({
      country,
      date: searchDate?.toISOString().split('T')[0],
      count: newsletters.length,
      newsletters,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * Télécharge le fichier HTML d'une newsletter sauvegardée
 * GET /api/newsletters/saved/download?country=France&department=75&date=2026-01-29
 */
newslettersRouter.get('/saved/download', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { country, department, date } = req.query;

    if (!country || typeof country !== 'string') {
      return res.status(400).json({ message: 'Country parameter is required' });
    }

    if (!date || typeof date !== 'string') {
      return res.status(400).json({ message: 'Date parameter is required' });
    }

    const searchDate = new Date(date);
    const departmentCode = (department as string) || null;

    // Récupérer le contenu HTML
    const html = await getNewsletterHtml(country, departmentCode, searchDate);

    if (!html) {
      return res.status(404).json({
        message: 'Newsletter HTML file not found',
        country,
        department: departmentCode,
        date: searchDate.toISOString().split('T')[0],
      });
    }

    // Envoyer le fichier HTML
    const fileName = `newsletter-${country}-${departmentCode || 'all'}-${searchDate.toISOString().split('T')[0]}.html`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(html);
  } catch (error) {
    return next(error);
  }
});
