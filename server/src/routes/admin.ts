import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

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
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});
