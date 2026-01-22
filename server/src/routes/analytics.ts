import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";

const formatDailyClicks = (value: unknown): number[] => {
  if (Array.isArray(value)) {
    if (value.length === 0) return [];
    if (typeof value[0] === "number") {
      return value as number[];
    }
    if (typeof value[0] === "object" && value[0] !== null) {
      return (value as Array<{ clicks: number }>).map((entry) => entry.clicks);
    }
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, number>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, clicks]) => clicks);
  }
  return [];
};

export const analyticsRouter = Router();

analyticsRouter.get("/overview", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const [adsCount, publishedCount, pendingCount, clicksSum, ctrAvg] = await Promise.all([
      prisma.ad.count({ where: { userId } }),
      prisma.ad.count({ where: { userId, status: "PUBLISHED" } }),
      prisma.ad.count({ where: { userId, status: "PENDING" } }),
      prisma.ad.aggregate({
        where: { userId },
        _sum: { clicks: true },
      }),
      prisma.ad.aggregate({
        where: { userId },
        _avg: { ctr: true },
      }),
    ]);

    return res.json({
      adsCount,
      publishedCount,
      pendingCount,
      totalClicks: clicksSum._sum.clicks ?? 0,
      avgCtr: Number(ctrAvg._avg.ctr ?? 0),
    });
  } catch (error) {
    return next(error);
  }
});

analyticsRouter.get("/ads/:id", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const ad = await prisma.ad.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!ad) {
      throw new ApiError(404, "Ad not found");
    }
    return res.json({
      id: ad.id,
      clicks: ad.clicks,
      ctr: ad.ctr,
      dailyClicks: formatDailyClicks(ad.dailyClicks),
      status: ad.status,
      title: ad.title,
      updatedAt: ad.updatedAt,
    });
  } catch (error) {
    return next(error);
  }
});
