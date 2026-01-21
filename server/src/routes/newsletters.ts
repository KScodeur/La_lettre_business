import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const newslettersRouter = Router();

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
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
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

    const maxSlots = 5;
    const ads = await prisma.ad.findMany({
      where: {
        status: { in: ["PUBLISHED", "SCHEDULED"] },
        country: payload.country,
        department: { contains: payload.departmentCode },
      },
      take: maxSlots,
      orderBy: { createdAt: "desc" },
    });

    const items = ads.map((ad) => ({ type: "CLIENT", data: ad }));
    if (items.length < maxSlots) {
      const affiliates = await prisma.affiliateOffer.findMany({
        where: {
          active: true,
          OR: [{ countries: { has: payload.country } }, { countries: { has: "All" } }],
        },
        orderBy: { priority: "asc" },
        take: maxSlots - items.length,
      });
      affiliates.forEach((offer) => items.push({ type: "AFFILIATE", data: offer }));
    }

    return res.json(items);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});

newslettersRouter.post("/send", requireAuth, requireAdmin, async (_req, res) => {
  res.status(202).json({ message: "Newsletter dispatch queued" });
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
