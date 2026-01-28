import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { config } from '../config.js';
import { createNewsletterQueue, NEWSLETTER_JOB_NAME } from '../queues/newsletterQueue.js';
import { buildNewsletterHtml, type NewsletterJobWithItems } from '../services/newsletterService.js';
import { sendNewsletterToSubscribers } from '../services/emailService.js';
import { selectAffiliateOffers, isAdActive } from '../services/newsletterSelection.js';

export const newslettersRouter = Router();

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

    const maxSlots = 10;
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

    const items = activeAds.map((ad) => ({ type: 'CLIENT', data: ad }));
    if (items.length < maxSlots) {
      const affiliates = await selectAffiliateOffers(
        payload.country,
        payload.departmentCode,
        maxSlots - items.length,
        false,
      );
      affiliates.forEach((offer) => items.push({ type: 'AFFILIATE', data: offer }));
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

    const maxSlots = 10;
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

    const items = activeAds.map((ad) => ({ type: 'CLIENT' as const, ad }));
    if (items.length < maxSlots) {
      const affiliates = await selectAffiliateOffers(
        payload.country,
        payload.departmentCode,
        maxSlots - items.length,
        false,
      );
      affiliates.forEach((offer) => items.push({ type: 'AFFILIATE' as const, affiliate: offer }));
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

    const maxSlots = 10;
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

    const items = ads.map((ad) => ({ type: 'CLIENT' as const, adId: ad.id }));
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

    const where: any = {};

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
