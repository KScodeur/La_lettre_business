import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const templateSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
  html: z.string().min(10),
  text: z.string().optional(),
  variables: z.record(z.any()).optional(),
});

export const templatesRouter = Router();

templatesRouter.get("/", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const templates = await prisma.newsletterTemplate.findMany({
      orderBy: { updatedAt: "desc" },
    });
    return res.json(templates);
  } catch (error) {
    return next(error);
  }
});

templatesRouter.get("/active", requireAuth, async (_req, res, next) => {
  try {
    const template = await prisma.newsletterTemplate.findFirst({
      where: { isActive: true },
    });
    return res.json(template);
  } catch (error) {
    return next(error);
  }
});

templatesRouter.post("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = templateSchema.parse(req.body);
    const created = await prisma.newsletterTemplate.create({ data: payload });
    return res.status(201).json(created);
  } catch (error) {
    return next(error);
  }
});

templatesRouter.put("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = templateSchema.parse(req.body);
    const updated = await prisma.newsletterTemplate.update({
      where: { id: req.params.id },
      data: {
        ...payload,
        version: { increment: 1 },
      },
    });
    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

templatesRouter.post("/:id/activate", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.newsletterTemplate.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    const activated = await prisma.newsletterTemplate.update({
      where: { id: req.params.id },
      data: { isActive: true },
    });

    return res.json(activated);
  } catch (error) {
    return next(error);
  }
});
