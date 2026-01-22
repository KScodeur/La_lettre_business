import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";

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
      throw new ApiError(404, "Promo not found");
    }
    if (promo.expirationDate && promo.expirationDate < new Date()) {
      throw new ApiError(400, "Promo expired");
    }
    if (promo.maxUses && promo.currentUses >= promo.maxUses) {
      throw new ApiError(400, "Promo limit reached");
    }
    return res.json(promo);
  } catch (error) {
    return next(error);
  }
});
