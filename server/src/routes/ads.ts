import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";
import { config } from "../config.js";
import { sendMail } from "../services/mailer.js";

export const adsRouter = Router();

type DailyClickEntry = { date: string; clicks: number };

const formatDailyClicks = (value: unknown): number[] => {
  if (Array.isArray(value)) {
    if (value.length === 0) return [];
    if (typeof value[0] === "number") {
      return value as number[];
    }
    if (typeof value[0] === "object" && value[0] !== null) {
      return (value as DailyClickEntry[]).map((entry) => entry.clicks);
    }
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, number>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, clicks]) => clicks);
  }
  return [];
};

const toDatedClicks = (value: unknown, todayKey: string): DailyClickEntry[] => {
  if (Array.isArray(value)) {
    if (value.length === 0) return [];
    if (typeof value[0] === "number") {
      const base = new Date(`${todayKey}T00:00:00Z`);
      return (value as number[]).map((clicks, index) => {
        const date = new Date(base);
        date.setUTCDate(base.getUTCDate() - (value.length - 1 - index));
        return { date: date.toISOString().slice(0, 10), clicks };
      });
    }
    if (typeof value[0] === "object" && value[0] !== null) {
      return value as DailyClickEntry[];
    }
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, number>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, clicks]) => ({ date, clicks }));
  }
  return [];
};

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
        status: (typeof status === "string" && status) ? status : undefined,
        country: (typeof country === "string" && country) ? country : undefined,
        department: (typeof department === "string" && department) ? department : undefined,
        sector: (typeof sector === "string" && sector) ? sector : undefined,
      },
      orderBy: { createdAt: "desc" },
    });
    const formatted = ads.map((ad) => ({
      ...ad,
      dailyClicks: formatDailyClicks(ad.dailyClicks),
    }));
    return res.json(formatted);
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
  imageUrl: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  price: z.number().int().optional(),
});

adsRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    const payload = adSchema.parse(req.body);
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const ad = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: userId, credits: { gt: 0 } },
        data: { credits: { decrement: 1 } },
      });
      if (updated.count === 0) {
        throw new ApiError(400, "Insufficient credits");
      }
      return tx.ad.create({
        data: {
          userId,
          title: payload.title,
          body: payload.body,
          department: payload.department,
        sector: payload.sector,
        country: payload.country ?? "France",
        ctaText: payload.ctaText,
        imageUrl: payload.imageUrl,
        targetUrl: payload.targetUrl,
          startDate: payload.startDate ? new Date(payload.startDate) : undefined,
          endDate: payload.endDate ? new Date(payload.endDate) : undefined,
          price: payload.price,
        },
      });
    });
    const adminRecipients = config.ADMIN_ALERT_RECIPIENTS?.split(",").map((email) => email.trim());
    if (adminRecipients && adminRecipients.length > 0 && config.SMTP_FROM) {
      try {
        await sendMail({
          from: config.SMTP_FROM,
          to: adminRecipients,
          subject: "Nouvelle annonce en attente",
          html: `<p>Nouvelle annonce PENDING : <strong>${ad.title}</strong> (${ad.department})</p>`,
        });
      } catch {
        // Ignore notification failures.
      }
    }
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

adsRouter.post("/:id/click", async (req, res, next) => {
  try {
    const ad = await prisma.ad.findUnique({ where: { id: req.params.id } });
    if (!ad) {
      throw new ApiError(404, "Ad not found");
    }

    const todayKey = new Date().toISOString().slice(0, 10);
    const dailyClicks = toDatedClicks(ad.dailyClicks, todayKey);
    const existing = dailyClicks.find((entry) => entry.date === todayKey);
    if (existing) {
      existing.clicks += 1;
    } else {
      dailyClicks.push({ date: todayKey, clicks: 1 });
    }
    dailyClicks.sort((a, b) => a.date.localeCompare(b.date));
    const nextClicks = ad.clicks + 1;
    const ctrBase = Math.max(1, dailyClicks.length * 100);
    const nextCtr = Number(Math.min(1, nextClicks / ctrBase).toFixed(4));

    const updated = await prisma.ad.update({
      where: { id: ad.id },
      data: {
        clicks: { increment: 1 },
        dailyClicks,
        ctr: nextCtr,
      },
    });
    return res.json({
      id: updated.id,
      clicks: updated.clicks,
      ctr: updated.ctr,
      dailyClicks: formatDailyClicks(updated.dailyClicks),
    });
  } catch (error) {
    return next(error);
  }
});
