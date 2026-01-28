import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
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

analyticsRouter.get("/open/:subscriberId/:jobId", async (req, res, next) => {
  try {
    const { subscriberId, jobId } = req.params;
    await prisma.subscriber
      .update({
        where: { id: subscriberId },
        data: {
          emailsOpened: { increment: 1 },
          lastOpenedAt: new Date(),
        },
      })
      .catch(() => null);
    await prisma.newsletterOpen
      .create({
        data: {
          subscriberId,
          jobId,
        },
      })
      .catch(() => null);

    res.setHeader("Content-Type", "image/gif");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    res.setHeader("Pragma", "no-cache");
    return res.send(
      Buffer.from(
        "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
        "base64",
      ),
    );
  } catch (error) {
    return next(error);
  }
});

analyticsRouter.get("/l/:trackId", async (req, res, next) => {
  try {
    const { trackId } = req.params;
    const link = await prisma.trackedLink.findUnique({
      where: { id: trackId },
    });
    if (!link) {
      return res.status(404).send("Lien expiré ou invalide");
    }

    await prisma.trackedLink.update({
      where: { id: trackId },
      data: { clickedAt: new Date() },
    });

    await prisma.subscriber
      .update({
        where: { id: link.subscriberId },
        data: {
          emailsClicked: { increment: 1 },
          lastClickedAt: new Date(),
        },
      })
      .catch(() => null);

    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    res.setHeader("Pragma", "no-cache");
    return res.redirect(link.originalUrl);
  } catch (error) {
    return next(error);
  }
});

analyticsRouter.get(
  "/newsletter/:jobId",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const { jobId } = req.params;
      const newsletterJob = await prisma.newsletterJob.findUnique({
        where: { id: jobId },
        include: {
          config: true,
          _count: { select: { items: true } },
        },
      });
      if (!newsletterJob) {
        throw new ApiError(404, "Newsletter job not found");
      }

      const whereClause = newsletterJob.config
        ? { status: "ACTIVE", country: newsletterJob.config.country }
        : { status: "ACTIVE" };

      const totalSent = await prisma.subscriber.count({
        where: whereClause,
      });

      const uniqueOpens = await prisma.newsletterOpen.count({
        where: { jobId },
        distinct: ["subscriberId"],
      });

      const uniqueClicks = await prisma.trackedLink.count({
        where: {
          jobId,
          clickedAt: { not: null },
        },
        distinct: ["subscriberId"],
      });

      return res.json({
        jobId,
        totalSent,
        uniqueOpens,
        uniqueClicks,
        openRate: totalSent > 0 ? (uniqueOpens / totalSent) * 100 : 0,
        clickRate: totalSent > 0 ? (uniqueClicks / totalSent) * 100 : 0,
        itemsCount: newsletterJob._count.items,
        status: newsletterJob.status,
        scheduledAt: newsletterJob.scheduledAt,
        sentAt: newsletterJob.sentAt,
      });
    } catch (error) {
      return next(error);
    }
  },
);
