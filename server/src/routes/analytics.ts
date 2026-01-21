import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";

export const analyticsRouter = Router();

analyticsRouter.get("/overview", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const [adsCount, clicksSum, ctrAvg] = await Promise.all([
      prisma.ad.count({ where: { userId } }),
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
      totalClicks: clicksSum._sum.clicks ?? 0,
      avgCtr: ctrAvg._avg.ctr ?? 0,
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
      dailyClicks: ad.dailyClicks ?? [],
    });
  } catch (error) {
    return next(error);
  }
});
