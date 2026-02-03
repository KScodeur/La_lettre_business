import { Router } from "express";
import { z } from "zod";
import Stripe from "stripe";
import { config } from "../config.js";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";

export const checkoutRouter = Router();
const stripe = new Stripe(config.STRIPE_SECRET_KEY ?? '', { apiVersion: "2024-06-20" });

const sanitizeReturnTo = (value?: string) => {
  if (!value) return undefined;
  if (!value.startsWith("/")) return undefined;
  if (value.startsWith("//")) return undefined;
  return value;
};

const buildRedirectUrl = (
  baseUrl: string | undefined,
  fallbackOrigin: string | undefined,
  path: string,
  params: Record<string, string>,
) => {
  const fallback = fallbackOrigin ? `${fallbackOrigin}${path}` : `http://localhost:5173${path}`;
  const url = new URL(baseUrl ?? fallback);
  const search = new URLSearchParams(url.search);
  const rawParams: string[] = [];
  Object.entries(params).forEach(([key, value]) => {
    if (value === "{CHECKOUT_SESSION_ID}") {
      rawParams.push(`${encodeURIComponent(key)}=${value}`);
    } else {
      search.set(key, value);
    }
  });
  const encoded = search.toString();
  const query = [encoded, ...rawParams].filter(Boolean).join("&");
  url.search = query ? `?${query}` : "";
  return url.toString();
};

checkoutRouter.post("/pack", requireAuth, async (req, res, next) => {
  try {
    const payload = z
      .object({
        packId: z.string().min(4),
        promoCode: z.string().optional(),
        returnTo: z.string().optional(),
      })
      .parse(req.body);

    const pack = await prisma.pack.findUnique({
      where: { id: payload.packId },
      include: { features: true },
    });
    if (!pack) {
      throw new ApiError(404, "Pack not found");
    }

    let finalPrice = pack.price;
    let creditsToAdd = pack.credits;
    if (payload.promoCode) {
      const promo = await prisma.promoCode.findUnique({ where: { code: payload.promoCode } });
      if (!promo || !promo.active) {
        throw new ApiError(404, "Promo not found");
      }
      if (promo.expirationDate && promo.expirationDate < new Date()) {
        throw new ApiError(400, "Promo expired");
      }
      if (promo.maxUses && promo.currentUses >= promo.maxUses) {
        throw new ApiError(400, "Promo limit reached");
      }
      if (promo.type === "PERCENT") {
        finalPrice = Math.round(finalPrice * (1 - promo.value / 100));
      }
      if (promo.type === "FIXED") {
        finalPrice = Math.max(0, finalPrice - promo.value);
      }
      if (promo.type === "CREDIT_BONUS") {
        creditsToAdd += promo.value;
      }
    }

    const returnTo = sanitizeReturnTo(payload.returnTo);
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
    const successUrl = buildRedirectUrl(
      config.STRIPE_SUCCESS_URL,
      origin,
      "/pricing",
      {
        success: "1",
        session_id: "{CHECKOUT_SESSION_ID}",
        ...(returnTo ? { returnTo } : {}),
      },
    );
    const cancelUrl = buildRedirectUrl(
      config.STRIPE_CANCEL_URL,
      origin,
      "/pricing",
      {
        canceled: "1",
        ...(returnTo ? { returnTo } : {}),
      },
    );

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId: req.user?.sub ?? "",
        packId: pack.id,
        credits: String(creditsToAdd),
        finalPrice: String(finalPrice),
        ...(payload.promoCode ? { promoCode: payload.promoCode } : {}),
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
    return next(error);
  }
});

checkoutRouter.post("/confirm", requireAuth, async (req, res, next) => {
  try {
    const payload = z.object({ sessionId: z.string().min(4) }).parse(req.body);
    console.log("[Checkout Confirm] Processing confirmation for session:", payload.sessionId);

    const session = await stripe.checkout.sessions.retrieve(payload.sessionId);

    if (session.payment_status !== "paid") {
      console.log("[Checkout Confirm] Payment not completed for session:", payload.sessionId);
      throw new ApiError(400, "Payment not completed");
    }

    const metadata = session.metadata || {};

    if (!metadata.userId || metadata.userId !== req.user?.sub) {
      console.error("[Checkout Confirm] Forbidden - userId mismatch:", {
        metadataUserId: metadata.userId,
        requestUserId: req.user?.sub,
      });
      throw new ApiError(403, "Forbidden");
    }

    if (metadata.packId) {
      // Check for existing transaction (webhook may have already processed it)
      const existing = await prisma.transaction.findFirst({
        where: { provider: "stripe", providerRef: session.id },
      });

      if (existing) {
        console.log("[Checkout Confirm] Transaction already exists, skipping:", session.id);
      } else {
        console.log("[Checkout Confirm] Creating transaction for pack:", metadata.packId);

        const pack = await prisma.pack.findUnique({ where: { id: metadata.packId } });

        if (!pack) {
          console.error("[Checkout Confirm] Pack not found:", metadata.packId);
          throw new ApiError(404, "Pack not found");
        }

        const credits = Number(metadata.credits ?? pack.credits);
        const amount = Number(metadata.finalPrice ?? pack.price);

        console.log("[Checkout Confirm] Adding credits:", credits, "to user:", metadata.userId);

        // Use transaction to ensure atomicity
        await prisma.$transaction([
          prisma.user.update({
            where: { id: metadata.userId },
            data: {
              credits: { increment: credits },
              totalSpent: { increment: amount },
            },
          }),
          prisma.transaction.create({
            data: {
              userId: metadata.userId,
              packId: pack.id,
              amount,
              credits,
              status: "COMPLETED",
              provider: "stripe",
              providerRef: session.id,
            },
          }),
        ]);

        console.log("[Checkout Confirm] Transaction completed successfully");
      }
    }

    return res.json({ status: "ok" });
  } catch (error) {
    console.error("[Checkout Confirm] Error:", error);
    return next(error);
  }
});

checkoutRouter.post("/upsell", requireAuth, async (req, res, next) => {
  try {
    const payload = z
      .object({
        adId: z.string().min(4),
        returnTo: z.string().optional(),
      })
      .parse(req.body);
    const returnTo = sanitizeReturnTo(payload.returnTo);
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
    const successUrl = buildRedirectUrl(
      config.STRIPE_SUCCESS_URL,
      origin,
      "/dashboard",
      {
        upgraded: "true",
        session_id: "{CHECKOUT_SESSION_ID}",
        ...(returnTo ? { returnTo } : {}),
      },
    );
    const cancelUrl = buildRedirectUrl(
      config.STRIPE_CANCEL_URL,
      origin,
      "/upsell",
      {
        canceled: "1",
        ...(returnTo ? { returnTo } : {}),
      },
    );
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: successUrl,
      cancel_url: cancelUrl,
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
    return next(error);
  }
});
