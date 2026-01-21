import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const usersRouter = Router();

usersRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user?.sub } });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      credits: user.credits,
      companyName: user.companyName,
      vatNumber: user.vatNumber,
      status: user.status,
    });
  } catch (error) {
    return next(error);
  }
});

usersRouter.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const payload = z
      .object({
        name: z.string().min(2).optional(),
        companyName: z.string().optional(),
        vatNumber: z.string().optional(),
      })
      .parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.user?.sub },
      data: payload,
    });

    return res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      credits: user.credits,
      companyName: user.companyName,
      vatNumber: user.vatNumber,
      status: user.status,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});
