import { Router } from "express";
import { z } from "zod";
import Stripe from "stripe";
import { config } from "../config.js";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const checkoutRouter = Router();
const stripe = new Stripe(config.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" });

checkoutRouter.post("/pack", requireAuth, async (req, res, next) => {
  try {
    const payload = z
      .object({
        packId: z.string().min(4),
        promoCode: z.string().optional(),
      })
      .parse(req.body);

    const pack = await prisma.pack.findUnique({
      where: { id: payload.packId },
      include: { features: true },
    });
    if (!pack) {
      return res.status(404).json({ message: "Pack not found" });
    }

    let finalPrice = pack.price;
    if (payload.promoCode) {
      const promo = await prisma.promoCode.findUnique({ where: { code: payload.promoCode } });
      if (promo && promo.active) {
        if (promo.expirationDate && promo.expirationDate < new Date()) {
          return res.status(400).json({ message: "Promo expired" });
        }
        if (promo.maxUses && promo.currentUses >= promo.maxUses) {
          return res.status(400).json({ message: "Promo limit reached" });
        }
        if (promo.type === "PERCENT") {
          finalPrice = Math.round(finalPrice * (1 - promo.value / 100));
        }
        if (promo.type === "FIXED") {
          finalPrice = Math.max(0, finalPrice - promo.value);
        }
      }
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: config.STRIPE_SUCCESS_URL,
      cancel_url: config.STRIPE_CANCEL_URL,
      metadata: {
        userId: req.user?.sub ?? "",
        packId: pack.id,
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: finalPrice * 100,
            product_data: {
              name: pack.name,
              description: pack.description,
            },
          },
        },
      ],
    });
    return res.json({ checkoutUrl: session.url });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});

checkoutRouter.post("/upsell", requireAuth, async (req, res, next) => {
  try {
    const payload = z.object({ adId: z.string().min(4) }).parse(req.body);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: config.STRIPE_SUCCESS_URL,
      cancel_url: config.STRIPE_CANCEL_URL,
      metadata: {
        userId: req.user?.sub ?? "",
        adId: payload.adId,
        upsell: "premium",
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: 2900,
            product_data: {
              name: "Premium Boost",
              description: "Top position garantie",
            },
          },
        },
      ],
    });
    return res.json({ checkoutUrl: session.url });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid payload", issues: error.issues });
    }
    return next(error);
  }
});
