import { Router } from "express";
import Stripe from "stripe";
import { config } from "../config.js";
import { prisma } from "../db/prisma.js";

export const webhooksRouter = Router();
const stripe = new Stripe(config.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" });

webhooksRouter.post("/stripe", async (req, res) => {
  const signature = req.headers["stripe-signature"];
  if (!signature || typeof signature !== "string") {
    return res.status(400).send("Missing signature");
  }

  let event: Stripe.Event;
  try {
    const payload = req.body instanceof Buffer ? req.body : Buffer.from(req.body as string);
    event = stripe.webhooks.constructEvent(payload, signature, config.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    return res.status(400).send(`Webhook Error: ${(error as Error).message}`);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const metadata = session.metadata || {};
    if (metadata.packId && metadata.userId) {
      const pack = await prisma.pack.findUnique({ where: { id: metadata.packId } });
      if (pack) {
        await prisma.user.update({
          where: { id: metadata.userId },
          data: { credits: { increment: pack.credits } },
        });
        await prisma.transaction.create({
          data: {
            userId: metadata.userId,
            packId: pack.id,
            amount: pack.price,
            credits: pack.credits,
            status: "COMPLETED",
            provider: "stripe",
          },
        });
      }
    }

    if (metadata.upsell === "premium" && metadata.adId && metadata.userId) {
      await prisma.ad.updateMany({
        where: { id: metadata.adId, userId: metadata.userId },
        data: { isPremium: true },
      });
    }
  }

  return res.json({ received: true });
});
