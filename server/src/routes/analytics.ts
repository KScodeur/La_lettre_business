import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";
import {
  exportOverviewCsv,
  exportAdCsv,
  exportNewsletterCsv,
  exportAdsListCsv,
} from "../services/exportCsvService.js";
import {
  generateOverviewPdf,
  generateAdPdf,
  generateNewsletterPdf,
} from "../services/exportPdfService.js";

type DailyClickEntry = {
  date: string;
  clicks: number;
};

const buildDailyClickTimeline = (value: unknown, todayKey: string): DailyClickEntry[] => {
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

const extractClickSeries = (timeline: DailyClickEntry[]): number[] =>
  timeline.map((entry) => entry.clicks);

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
    const todayKey = new Date().toISOString().slice(0, 10);
    const dailyTimeline = buildDailyClickTimeline(ad.dailyClicks, todayKey);

    const newsletterItems = await prisma.newsletterItem.findMany({
      where: { adId: ad.id },
      include: { job: true },
    });
    const jobIds = Array.from(new Set(newsletterItems.map((item) => item.jobId)));
    const jobs = jobIds.length
      ? await prisma.newsletterJob.findMany({
          where: { id: { in: jobIds } },
          orderBy: { scheduledAt: "desc" },
          take: 10,
          include: {
            _count: {
              select: { newsletterOpens: true, trackedLinks: true, items: true },
            },
            config: true,
          },
        })
      : [];

    const newsletterHistory = jobs.map((job) => ({
      jobId: job.id,
      scheduledAt: job.scheduledAt,
      sentAt: job.sentAt,
      status: job.status,
      departmentCode: job.departmentCode,
      country: job.country ?? job.config?.country,
      totalOpens: job._count.newsletterOpens,
      totalClicks: job._count.trackedLinks,
      itemsCount: job._count.items,
    }));

    const totalNewsletterClicks = newsletterHistory.reduce(
      (sum, record) => sum + record.totalClicks,
      0,
    );

    const averageClicksPerNewsletter =
      newsletterHistory.length > 0 ? totalNewsletterClicks / newsletterHistory.length : 0;

    const relatedDepartments = Array.from(
      new Set(
        newsletterHistory
          .map((record) => record.departmentCode)
          .filter((code): code is string => Boolean(code)),
      ),
    );

    return res.json({
      id: ad.id,
      title: ad.title,
      body: ad.body,
      department: ad.department,
      sector: ad.sector,
      status: ad.status,
      clicks: ad.clicks,
      ctr: ad.ctr,
      imageUrl: ad.imageUrl,
      isPremium: ad.isPremium,
      country: ad.country,
      targetUrl: ad.targetUrl,
      createdAt: ad.createdAt,
      updatedAt: ad.updatedAt,
      dailyClicks: extractClickSeries(dailyTimeline),
      dailyClicksTimeline: dailyTimeline,
      newsletterHistory,
      averageClicksPerNewsletter,
      newsletterCount: newsletterHistory.length,
      lastNewsletterSentAt: newsletterHistory[0]?.sentAt ?? null,
      relatedDepartments,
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

// ============ ENDPOINTS D'EXPORT CSV ============

/**
 * Export CSV des statistiques globales de l'utilisateur
 */
analyticsRouter.get("/export/overview", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const csv = await exportOverviewCsv(userId);

    const filename = `stats-overview-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send("\uFEFF" + csv); // UTF-8 BOM for Excel compatibility
  } catch (error) {
    return next(error);
  }
});

/**
 * Export CSV des statistiques d'une annonce spécifique
 */
analyticsRouter.get("/export/ad/:id", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const csv = await exportAdCsv(req.params.id, userId);

    const filename = `ad-${req.params.id}-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send("\uFEFF" + csv);
  } catch (error) {
    return next(error);
  }
});

/**
 * Export CSV des statistiques d'une newsletter spécifique (admin only)
 */
analyticsRouter.get(
  "/export/newsletter/:jobId",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const csv = await exportNewsletterCsv(req.params.jobId);

      const filename = `newsletter-${req.params.jobId}-${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      return res.send("\uFEFF" + csv);
    } catch (error) {
      return next(error);
    }
  },
);

/**
 * Export CSV de la liste de toutes les annonces de l'utilisateur
 */
analyticsRouter.get("/export/ads", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const csv = await exportAdsListCsv(userId);

    const filename = `ads-list-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send("\uFEFF" + csv);
  } catch (error) {
    return next(error);
  }
});

// ============ ENDPOINTS D'EXPORT PDF ============

/**
 * Export PDF des statistiques globales de l'utilisateur
 */
analyticsRouter.get("/export/overview/pdf", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const pdfBuffer = await generateOverviewPdf(userId);

    const filename = `stats-overview-${new Date().toISOString().slice(0, 10)}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
});

/**
 * Export PDF des statistiques d'une annonce spécifique
 */
analyticsRouter.get("/export/ad/:id/pdf", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const pdfBuffer = await generateAdPdf(req.params.id, userId);

    const filename = `ad-${req.params.id}-${new Date().toISOString().slice(0, 10)}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
});

/**
 * Export PDF des statistiques d'une newsletter spécifique (admin only)
 */
analyticsRouter.get(
  "/export/newsletter/:jobId/pdf",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const pdfBuffer = await generateNewsletterPdf(req.params.jobId);

      const filename = `newsletter-${req.params.jobId}-${new Date().toISOString().slice(0, 10)}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Length", pdfBuffer.length);
      return res.send(pdfBuffer);
    } catch (error) {
      return next(error);
    }
  },
);
