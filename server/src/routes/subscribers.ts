import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { createPendingSubscription, confirmSubscription } from '../services/subscriptionService.js';

export const subscribersRouter = Router();

const subscribeSchema = z.object({
  email: z.string().email(),
  country: z.string().optional(),
  department: z.string().optional(),
  preferences: z
    .object({
      newsletter: z.boolean().default(true),
    })
    .optional(),
});

subscribersRouter.post('/subscribe', async (req, res, next) => {
  try {
    const payload = subscribeSchema.parse(req.body);

    const existing = await prisma.subscriber.findUnique({
      where: { email: payload.email },
    });

    if (existing?.status === 'ACTIVE') {
      return res.status(409).json({
        message: 'Déjà abonné',
        alreadySubscribed: true,
      });
    }

    if (existing?.status === 'BOUNCED' || existing?.status === 'COMPLAINED') {
      return res.status(400).json({
        message: 'Abonnement bloqué pour cet email',
      });
    }

    await createPendingSubscription({
      email: payload.email,
      preferences: payload.preferences,
      country: payload.country,
      department: payload.department,
      ip: req.ip,
    });

    return res.status(202).json({
      message: 'Email de confirmation envoyé',
      pending: true,
    });
  } catch (error) {
    return next(error);
  }
});

subscribersRouter.get('/unsubscribe/:token', async (req, res, next) => {
  try {
    const { token } = req.params;

    const subscriber = await prisma.subscriber.findUnique({
      where: { unsubscribeToken: token },
    });

    if (!subscriber) {
      return res.status(404).json({ message: 'Lien invalide' });
    }

    await prisma.subscriber.update({
      where: { id: subscriber.id },
      data: {
        status: 'UNSUBSCRIBED',
        unsubscribedAt: new Date(),
      },
    });

    return res.send(`
      <!DOCTYPE html>
      <html>
      <head><title>Désinscription confirmée</title></head>
      <body>
        <h1>Vous avez été désabonné</h1>
        <p>Vous ne recevrez plus nos newsletters.</p>
      </body>
      </html>
    `);
  } catch (error) {
    return next(error);
  }
});

subscribersRouter.get('/confirm/:token', async (req, res) => {
  try {
    await confirmSubscription(req.params.token);

    return res.send(`
      <!DOCTYPE html>
      <html>
      <head><title>Inscription confirmée</title></head>
      <body>
        <h1>Merci pour votre inscription !</h1>
        <p>Vous recevrez bientôt nos newsletters.</p>
      </body>
      </html>
    `);
  } catch (error) {
    return res.status(400).send(`
      <!DOCTYPE html>
      <html>
      <head><title>Erreur</title></head>
      <body>
        <h1>Lien de confirmation invalide ou expiré</h1>
        <p>Veuillez vous réinscrire.</p>
      </body>
      </html>
    `);
  }
});

subscribersRouter.get('/preferences/:token', async (_req, res) => {
  return res.status(501).json({ message: 'Gestion des préférences non implémentée' });
});

subscribersRouter.get('/stats', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const total = await prisma.subscriber.count({
      where: { status: 'ACTIVE' },
    });

    return res.json({ total });
  } catch (error) {
    return next(error);
  }
});
