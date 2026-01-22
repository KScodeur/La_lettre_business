import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { config } from "../config.js";
import { sendMail } from "../services/mailer.js";

export const adminRouter = Router();

adminRouter.get("/users", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { joinedAt: "desc" } });
    return res.json(users);
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/users/:id/status", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z.object({ status: z.enum(["ACTIVE", "BANNED"]) }).parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { status: payload.status },
    });
    return res.json(user);
  } catch (error) {
    return next(error);
  }
});

adminRouter.get("/ads", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const ads = await prisma.ad.findMany({
      where: { status: status as any },
      orderBy: { createdAt: "desc" },
      include: { user: true },
    });
    const formatted = ads.map((ad) => ({
      ...ad,
      dailyClicks: Array.isArray(ad.dailyClicks)
        ? ad.dailyClicks
        : ad.dailyClicks
          ? Object.entries(ad.dailyClicks as Record<string, number>)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([, clicks]) => clicks)
          : [],
    }));
    return res.json(formatted);
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/ads/:id/status", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z
      .object({ status: z.enum(["DRAFT", "PENDING", "PUBLISHED", "SCHEDULED", "REJECTED"]) })
      .parse(req.body);
    const ad = await prisma.ad.update({
      where: { id: req.params.id },
      data: { status: payload.status },
    });
    if (config.SMTP_FROM) {
      const user = await prisma.user.findUnique({ where: { id: ad.userId } });
      if (user?.email) {
        try {
          await sendMail({
            from: config.SMTP_FROM,
            to: user.email,
            subject: "Mise a jour de votre annonce",
            html: `<p>Le statut de votre annonce <strong>${ad.title}</strong> est maintenant : <strong>${payload.status}</strong>.</p>`,
          });
        } catch {
          // Ignore notification failures.
        }
      }
    }
    return res.json(ad);
  } catch (error) {
    return next(error);
  }
});

adminRouter.get("/transactions", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const transactions = await prisma.transaction.findMany({
      include: { user: true, pack: true },
      orderBy: { createdAt: "desc" },
    });
    return res.json(transactions);
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/transactions/:id/refund", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: req.params.id },
    });
    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }
    if (transaction.status !== "COMPLETED") {
      return res.status(400).json({ message: "Transaction not refundable" });
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: transaction.userId } });
      if (!user) {
        throw new Error("User not found");
      }
      const nextCredits = Math.max(0, user.credits - transaction.credits);
      await tx.user.update({
        where: { id: user.id },
        data: { credits: nextCredits },
      });
      return tx.transaction.update({
        where: { id: transaction.id },
        data: { status: "REFUNDED" },
      });
    });

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});
