import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const analyticsRouter = Router();

analyticsRouter.get("/overview", requireAuth, async (req, res, next) => {
  try {
    const [adsCount, clicksSum, ctrAvg] = await Promise.all([
      prisma.ad.count({ where: { userId: req.user?.sub } }),
      prisma.ad.aggregate({
        where: { userId: req.user?.sub },
        _sum: { clicks: true },
      }),
      prisma.ad.aggregate({
        where: { userId: req.user?.sub },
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
    const ad = await prisma.ad.findFirst({
      where: { id: req.params.id, userId: req.user?.sub },
    });
    if (!ad) {
      return res.status(404).json({ message: "Ad not found" });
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
