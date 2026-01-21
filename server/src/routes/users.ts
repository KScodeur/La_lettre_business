import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";

export const usersRouter = Router();

usersRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new ApiError(404, "User not found");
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

    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const user = await prisma.user.update({
      where: { id: userId },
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
    return next(error);
  }
});
