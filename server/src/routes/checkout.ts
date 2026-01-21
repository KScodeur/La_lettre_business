import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";

export const checkoutRouter = Router();

checkoutRouter.post("/pack", requireAuth, (req, res, next) => {
  try {
    const payload = z
      .object({
        packId: z.string().min(4),
        promoCode: z.string().optional(),
      })
      .parse(req.body);
    res.json({ checkoutUrl: `/checkout/session/${payload.packId}` });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});

checkoutRouter.post("/upsell", requireAuth, (req, res, next) => {
  try {
    const payload = z.object({ adId: z.string().min(4) }).parse(req.body);
    res.json({ checkoutUrl: `/checkout/upsell/${payload.adId}` });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});
