import crypto from 'crypto';
import { prisma } from '../db/prisma.js';
import { config } from '../config.js';
import { sendEmail } from './emailService.js';

const resolveBaseUrl = () => {
  const raw = config.PUBLIC_ASSET_BASE_URL ?? config.CORS_ORIGIN ?? '';
  const base = raw.includes(',') ? raw.split(',')[0].trim() : raw.trim();
  return base.replace(/\/$/, '');
};

type PendingSubscriptionPayload = {
  email: string;
  preferences?: unknown;
  country?: string;
  department?: string;
  ip?: string | null;
};

export const createPendingSubscription = async (payload: PendingSubscriptionPayload) => {
  await prisma.pendingSubscription.deleteMany({ where: { email: payload.email } });

  const confirmToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.pendingSubscription.create({
    data: {
      email: payload.email,
      confirmToken,
      preferences: payload.preferences,
      country: payload.country,
      department: payload.department,
      ip: payload.ip ?? undefined,
      expiresAt,
    },
  });

  const confirmLink = `${resolveBaseUrl()}/subscribers/confirm/${confirmToken}`;

  await sendEmail({
    to: payload.email,
    subject: 'Confirmez votre inscription',
    html: `
      <h1>Confirmez votre inscription</h1>
      <p>Cliquez sur le lien ci-dessous pour confirmer :</p>
      <a href="${confirmLink}">Confirmer mon inscription</a>
      <p>Ce lien expire dans 24 heures.</p>
    `,
  });

  return { confirmToken, expiresAt };
};

export const confirmSubscription = async (token: string) => {
  const pending = await prisma.pendingSubscription.findUnique({
    where: { confirmToken: token },
  });

  if (!pending || pending.expiresAt < new Date()) {
    throw new Error('Lien de confirmation invalide ou expiré');
  }

  const unsubscribeToken = crypto.randomBytes(32).toString('hex');

  const subscriber = await prisma.subscriber.upsert({
    where: { email: pending.email },
    create: {
      email: pending.email,
      unsubscribeToken,
      status: 'ACTIVE',
      preferences: pending.preferences,
      country: pending.country,
      department: pending.department,
      consentIP: pending.ip ?? null,
      consentAt: new Date(),
    },
    update: {
      status: 'ACTIVE',
      unsubscribedAt: null,
      unsubscribeToken,
      preferences: pending.preferences,
      country: pending.country,
      department: pending.department,
      consentIP: pending.ip ?? undefined,
      consentAt: new Date(),
    },
  });

  await prisma.pendingSubscription.delete({ where: { id: pending.id } });

  return subscriber;
};
