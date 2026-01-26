import { Router } from "express";
import Stripe from "stripe";
import { config } from "../config.js";
import { prisma } from "../db/prisma.js";

export const webhooksRouter = Router();
const stripe = new Stripe(config.STRIPE_SECRET_KEY ?? '', { apiVersion: "2024-06-20" });

webhooksRouter.post("/stripe", async (req, res) => {
  const signature = req.headers["stripe-signature"];
  if (!signature || typeof signature !== "string") {
    console.error("[Webhook] Missing signature");
    return res.status(400).send("Missing signature");
  }

  let event: Stripe.Event;
  try {
    const payload = req.body instanceof Buffer ? req.body : Buffer.from(req.body as string);
    event = stripe.webhooks.constructEvent(payload, signature, config.STRIPE_WEBHOOK_SECRET ?? '');
  } catch (error) {
    console.error("[Webhook] Signature verification failed:", (error as Error).message);
    return res.status(400).send(`Webhook Error: ${(error as Error).message}`);
  }

  console.log("[Webhook] Received event:", event.type);

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const metadata = session.metadata || {};

    console.log("[Webhook] Processing checkout session:", session.id);
    console.log("[Webhook] Metadata:", metadata);

    if (metadata.packId && metadata.userId) {
      try {
        // Check for existing transaction to prevent duplicates
        const existing = await prisma.transaction.findFirst({
          where: { provider: "stripe", providerRef: session.id },
        });

        if (existing) {
          console.log("[Webhook] Transaction already exists, skipping:", session.id);
        } else {
          console.log("[Webhook] Creating new transaction for pack:", metadata.packId);

          const pack = await prisma.pack.findUnique({ where: { id: metadata.packId } });

          if (!pack) {
            console.error("[Webhook] Pack not found:", metadata.packId);
            return res.status(404).json({ error: "Pack not found" });
          }

          const credits = Number(metadata.credits ?? pack.credits);
          const amount = Number(metadata.finalPrice ?? pack.price);

          console.log("[Webhook] Adding credits:", credits, "to user:", metadata.userId);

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

          console.log("[Webhook] Transaction completed successfully");
        }
      } catch (error) {
        console.error("[Webhook] Error processing pack purchase:", error);
        return res.status(500).json({ error: "Failed to process payment" });
      }
    }

    // Handle upsell (premium boost)
    if (metadata.upsell === "premium" && metadata.adId && metadata.userId) {
      try {
        console.log("[Webhook] Processing premium upsell for ad:", metadata.adId);
        const result = await prisma.ad.updateMany({
          where: { id: metadata.adId, userId: metadata.userId },
          data: { isPremium: true },
        });
        console.log("[Webhook] Premium upsell completed, ads updated:", result.count);
      } catch (error) {
        console.error("[Webhook] Error processing upsell:", error);
      }
    }
  }

  return res.json({ received: true });
});
