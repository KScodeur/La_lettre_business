import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const affiliatesRouter = Router();

const affiliateSchema = z.object({
  title: z.string().min(3),
  body: z.string().min(10),
  ctaText: z.string().min(2),
  targetUrl: z.string().url(),
  imageUrl: z.string().url().optional(),
  countries: z.array(z.string().min(2)),
  active: z.boolean().optional(),
  priority: z.number().int().min(1).max(10).optional(),
});

affiliatesRouter.get("/", async (_req, res, next) => {
  try {
    const offers = await prisma.affiliateOffer.findMany({ orderBy: { priority: "asc" } });
    return res.json(offers);
  } catch (error) {
    return next(error);
  }
});

affiliatesRouter.post("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = affiliateSchema.parse(req.body);
    const offer = await prisma.affiliateOffer.create({ data: payload });
    return res.status(201).json(offer);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});

affiliatesRouter.patch("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = affiliateSchema.partial().parse(req.body);
    const offer = await prisma.affiliateOffer.update({
      where: { id: req.params.id },
      data: payload,
    });
    return res.json(offer);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});

affiliatesRouter.delete("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.affiliateOffer.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});
