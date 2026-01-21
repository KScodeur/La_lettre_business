import { Router } from "express";
import { prisma } from "../db/prisma.js";

export const packsRouter = Router();

packsRouter.get("/", async (_req, res, next) => {
  try {
    const packs = await prisma.pack.findMany({
      include: { features: true },
      orderBy: { price: "asc" },
    });
    return res.json(packs);
  } catch (error) {
    return next(error);
  }
});
