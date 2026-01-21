import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";

export const adsRouter = Router();

adsRouter.get("/", requireAuth, async (req, res, next) => {
  try {
    const { status, country, department, sector } = req.query;
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const ads = await prisma.ad.findMany({
      where: {
        userId,
        status: typeof status === "string" ? status : undefined,
        country: typeof country === "string" ? country : undefined,
        department: typeof department === "string" ? department : undefined,
        sector: typeof sector === "string" ? sector : undefined,
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json(ads);
  } catch (error) {
    return next(error);
  }
});

const adSchema = z.object({
  title: z.string().min(3),
  body: z.string().min(10),
  department: z.string().min(2),
  sector: z.string().min(2),
  country: z.string().min(2).optional(),
  ctaText: z.string().optional(),
  targetUrl: z.string().url().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

adsRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    const payload = adSchema.parse(req.body);
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const ad = await prisma.ad.create({
      data: {
        userId,
        title: payload.title,
        body: payload.body,
        department: payload.department,
        sector: payload.sector,
        country: payload.country ?? "France",
        ctaText: payload.ctaText,
        targetUrl: payload.targetUrl,
        startDate: payload.startDate ? new Date(payload.startDate) : undefined,
        endDate: payload.endDate ? new Date(payload.endDate) : undefined,
      },
    });
    return res.status(201).json(ad);
  } catch (error) {
    return next(error);
  }
});

adsRouter.patch("/:id", requireAuth, async (req, res, next) => {
  try {
    const payload = adSchema.partial().parse(req.body);
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const existing = await prisma.ad.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) {
      throw new ApiError(404, "Ad not found");
    }

    const ad = await prisma.ad.update({
      where: { id: existing.id },
      data: {
        ...payload,
        startDate: payload.startDate ? new Date(payload.startDate) : undefined,
        endDate: payload.endDate ? new Date(payload.endDate) : undefined,
      },
    });
    return res.json(ad);
  } catch (error) {
    return next(error);
  }
});

adsRouter.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const existing = await prisma.ad.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) {
      throw new ApiError(404, "Ad not found");
    }
    await prisma.ad.delete({ where: { id: existing.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

adsRouter.post("/:id/upgrade-premium", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const existing = await prisma.ad.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) {
      throw new ApiError(404, "Ad not found");
    }

    const ad = await prisma.ad.update({
      where: { id: existing.id },
      data: { isPremium: true },
    });
    return res.json(ad);
  } catch (error) {
    return next(error);
  }
});
