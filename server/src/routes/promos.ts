import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const promosRouter = Router();

const promoSchema = z.object({
  code: z.string().min(3),
  type: z.enum(["PERCENT", "FIXED", "CREDIT_BONUS"]),
  value: z.number().int().positive(),
  maxUses: z.number().int().positive().optional(),
  expirationDate: z.string().datetime().optional(),
  active: z.boolean().optional(),
});

promosRouter.get("/", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } });
    return res.json(promos);
  } catch (error) {
    return next(error);
  }
});

promosRouter.post("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = promoSchema.parse(req.body);
    const promo = await prisma.promoCode.create({
      data: {
        ...payload,
        expirationDate: payload.expirationDate ? new Date(payload.expirationDate) : undefined,
      },
    });
    return res.status(201).json(promo);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});

promosRouter.patch("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = promoSchema.partial().parse(req.body);
    const promo = await prisma.promoCode.update({
      where: { id: req.params.id },
      data: {
        ...payload,
        expirationDate: payload.expirationDate ? new Date(payload.expirationDate) : undefined,
      },
    });
    return res.json(promo);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});

promosRouter.delete("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.promoCode.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

promosRouter.post("/verify", async (req, res, next) => {
  try {
    const payload = z.object({ code: z.string().min(3) }).parse(req.body);
    const promo = await prisma.promoCode.findUnique({ where: { code: payload.code } });
    if (!promo || !promo.active) {
      return res.status(404).json({ message: "Promo not found" });
    }
    if (promo.expirationDate && promo.expirationDate < new Date()) {
      return res.status(400).json({ message: "Promo expired" });
    }
    if (promo.maxUses && promo.currentUses >= promo.maxUses) {
      return res.status(400).json({ message: "Promo limit reached" });
    }
    return res.json(promo);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});
