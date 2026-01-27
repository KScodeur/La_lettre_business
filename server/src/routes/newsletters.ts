import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { config } from "../config.js";
import { createNewsletterQueue } from "../queues/newsletterQueue.js";
import { buildNewsletterHtml, sendNewsletterEmail } from "../services/newsletterService.js";

export const newslettersRouter = Router();

type AffiliateOfferSelection = {
  id: string;
  priority: number;
  rotationEnabled: boolean;
  servedCount: number;
  lastServedAt: Date | null;
  createdAt: Date;
  countries: string[];
  departments: string[];
};

const matchesDepartment = (offer: AffiliateOfferSelection, departmentCode: string) => {
  if (!offer.departments || offer.departments.length === 0) return true;
  if (offer.departments.includes("All")) return true;
  return offer.departments.includes(departmentCode);
};

const sortAffiliates = (a: AffiliateOfferSelection, b: AffiliateOfferSelection) => {
  if (a.priority !== b.priority) return a.priority - b.priority;
  if (a.rotationEnabled !== b.rotationEnabled) {
    return a.rotationEnabled ? 1 : -1;
  }
  if (!a.rotationEnabled && !b.rotationEnabled) {
    return a.createdAt.getTime() - b.createdAt.getTime();
  }
  const aLast = a.lastServedAt ? a.lastServedAt.getTime() : 0;
  const bLast = b.lastServedAt ? b.lastServedAt.getTime() : 0;
  if (aLast !== bLast) return aLast - bLast;
  if (a.servedCount !== b.servedCount) return a.servedCount - b.servedCount;
  return a.createdAt.getTime() - b.createdAt.getTime();
};

const selectAffiliateOffers = async (
  country: string,
  departmentCode: string,
  limit: number,
  updateUsage: boolean,
) => {
  if (limit <= 0) return [];
  const affiliates = await prisma.affiliateOffer.findMany({
    where: {
      active: true,
      OR: [{ countries: { has: country } }, { countries: { has: "All" } }],
    },
  });
  const filtered = affiliates.filter((offer) =>
    matchesDepartment(offer as AffiliateOfferSelection, departmentCode),
  );
  const selected = filtered.sort(sortAffiliates).slice(0, limit);
  if (updateUsage && selected.length > 0) {
    const now = new Date();
    await prisma.$transaction(
      selected.map((offer) =>
        prisma.affiliateOffer.update({
          where: { id: offer.id },
          data: { servedCount: { increment: 1 }, lastServedAt: now },
        }),
      ),
    );
  }
  return selected;
};

newslettersRouter.get("/configs", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const configs = await prisma.newsletterConfig.findMany({ orderBy: { country: "asc" } });
    return res.json(configs);
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.patch("/configs/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z
      .object({
        frequency: z.string().optional(),
        day: z.string().optional(),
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

newslettersRouter.post("/preview", requireAuth, requireAdmin, async (req, res, next) => {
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
        status: { in: ["PUBLISHED", "SCHEDULED"] },
        country: payload.country,
        department: { contains: payload.departmentCode },
      },
      take: maxSlots,
      orderBy: [
        { isPremium: "desc" },  // Premium en premier
        { createdAt: "desc" },  // Puis plus récents
      ],
    });

    const items = ads.map((ad) => ({ type: "CLIENT", data: ad }));
    if (items.length < maxSlots) {
      const affiliates = await selectAffiliateOffers(
        payload.country,
        payload.departmentCode,
        maxSlots - items.length,
        false,
      );
      affiliates.forEach((offer) => items.push({ type: "AFFILIATE", data: offer }));
    }

    return res.json(items);
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.post("/preview-html", requireAuth, requireAdmin, async (req, res, next) => {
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
        status: { in: ["PUBLISHED", "SCHEDULED"] },
        country: payload.country,
        department: { contains: payload.departmentCode },
      },
      take: maxSlots,
      orderBy: [
        { isPremium: "desc" },  // Premium en premier
        { createdAt: "desc" },  // Puis plus récents
      ],
    });

    const items = ads.map((ad) => ({ type: "CLIENT" as const, ad }));
    if (items.length < maxSlots) {
      const affiliates = await selectAffiliateOffers(
        payload.country,
        payload.departmentCode,
        maxSlots - items.length,
        false,
      );
      affiliates.forEach((offer) => items.push({ type: "AFFILIATE" as const, affiliate: offer }));
    }

    const html = buildNewsletterHtml({
      id: "preview",
      configId: "preview",
      scheduledAt: new Date(),
      sentAt: null,
      status: "PREVIEW",
      createdAt: new Date(),
      config: { country: payload.country },
      items,
    } as any);

    return res.json({ html });
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.post("/send", requireAuth, requireAdmin, async (req, res, next) => {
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
      return res.status(404).json({ message: "Config not found" });
    }

    const maxSlots = 10;
    const ads = await prisma.ad.findMany({
      where: {
        status: { in: ["PUBLISHED", "SCHEDULED"] },
        country: payload.country,
        department: { contains: payload.departmentCode },
      },
      take: maxSlots,
      orderBy: [
        { isPremium: "desc" },  // Premium en premier
        { createdAt: "desc" },  // Puis plus récents
      ],
    });

    const items = ads.map((ad) => ({ type: "CLIENT" as const, adId: ad.id }));
    if (items.length < maxSlots) {
      const affiliates = await selectAffiliateOffers(
        payload.country,
        payload.departmentCode,
        maxSlots - items.length,
        true,
      );
      affiliates.forEach((offer) =>
        items.push({ type: "AFFILIATE" as const, affiliateId: offer.id }),
      );
    }

    const job = await prisma.newsletterJob.create({
      data: {
        configId: newsletterConfig.id,
        scheduledAt: new Date(),
        status: "QUEUED",
        items: {
          create: items.map((item, index) => ({
            type: item.type,
            adId: "adId" in item ? item.adId : undefined,
            affiliateId: "affiliateId" in item ? item.affiliateId : undefined,
            position: index + 1,
          })),
        },
      },
      include: { items: { include: { ad: true, affiliate: true } }, config: true },
    });

    if (config.REDIS_URL) {
      const { queue, connection } = createNewsletterQueue();
      await queue.add("dispatch", { jobId: job.id });
      await connection.quit();
      return res.status(202).json({ message: "Newsletter queued", jobId: job.id });
    }

    await prisma.newsletterJob.update({
      where: { id: job.id },
      data: { status: "SENDING" },
    });
    await sendNewsletterEmail(job as any);
    await prisma.newsletterJob.update({
      where: { id: job.id },
      data: { status: "SENT", sentAt: new Date() },
    });

    return res.status(201).json({ message: "Newsletter sent", jobId: job.id });
  } catch (error) {
    return next(error);
  }
});

newslettersRouter.get("/jobs", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const jobs = await prisma.newsletterJob.findMany({
      include: { items: true, config: true },
      orderBy: { scheduledAt: "desc" },
    });
    return res.json(jobs);
  } catch (error) {
    return next(error);
  }
});
