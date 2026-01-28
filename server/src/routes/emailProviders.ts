import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { emailProviderService } from '../services/emailProviderService.js';

const providerTypeEnum = z.enum(['SENDGRID', 'SMTP', 'SMTP_RELAY', 'EXPORT_ONLY', 'WEBHOOK']);

const createProviderSchema = z.object({
  name: z.string().min(1),
  type: providerTypeEnum,
  active: z.boolean().default(true),
  priority: z.number().default(0),
  dailyLimit: z.number().optional(),

  smtpHost: z.string().optional(),
  smtpPort: z.number().optional(),
  smtpSecure: z.boolean().optional(),
  smtpUser: z.string().optional(),
  smtpPassword: z.string().optional(),
  smtpFrom: z.string().optional(),

  sendgridApiKey: z.string().optional(),

  webhookUrl: z.string().optional(),
  webhookHeaders: z.record(z.string()).optional(),
});

const updateProviderSchema = z
  .object({
    name: z.string().min(1).optional(),
    type: providerTypeEnum.optional(),
    active: z.boolean().optional(),
    priority: z.number().optional(),
    dailyLimit: z.number().optional(),

    smtpHost: z.string().optional(),
    smtpPort: z.number().optional(),
    smtpSecure: z.boolean().optional(),
    smtpUser: z.string().optional(),
    smtpPassword: z.string().optional(),
    smtpFrom: z.string().optional(),

    sendgridApiKey: z.string().optional(),

    webhookUrl: z.string().optional(),
    webhookHeaders: z.record(z.string()).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Au moins un champ doit être fourni pour la mise à jour',
  });

const prioritySchema = z.object({
  direction: z.enum(['up', 'down']),
});

const parseDateParam = (value: unknown): Date | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

export const emailProvidersRouter = Router();

emailProvidersRouter.get('/', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const providers = await prisma.emailProvider.findMany({
      orderBy: [{ active: 'desc' }, { priority: 'desc' }],
      include: {
        _count: {
          select: { sendLogs: true },
        },
      },
    });
    return res.json(providers);
  } catch (error) {
    return next(error);
  }
});

emailProvidersRouter.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = createProviderSchema.parse(req.body);
    const provider = await prisma.emailProvider.create({
      data: payload,
    });
    return res.status(201).json(provider);
  } catch (error) {
    return next(error);
  }
});

emailProvidersRouter.get('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const provider = await prisma.emailProvider.findUnique({
      where: { id: req.params.id },
      include: {
        sendLogs: {
          take: 20,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    return res.json(provider);
  } catch (error) {
    return next(error);
  }
});

emailProvidersRouter.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = updateProviderSchema.parse(req.body);
    const provider = await prisma.emailProvider.update({
      where: { id: req.params.id },
      data: payload,
    });
    return res.json(provider);
  } catch (error) {
    return next(error);
  }
});

emailProvidersRouter.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const provider = await prisma.emailProvider.findUnique({ where: { id: req.params.id } });
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    await prisma.emailProvider.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

emailProvidersRouter.post('/:id/test', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const result = await emailProviderService.testProviderConnection(req.params.id);
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

emailProvidersRouter.post('/:id/priority', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { direction } = prioritySchema.parse(req.body);
    const provider = await prisma.emailProvider.findUnique({
      where: { id: req.params.id },
    });

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    const adjustment = direction === 'up' ? 1 : -1;
    const updated = await prisma.emailProvider.update({
      where: { id: req.params.id },
      data: { priority: provider.priority + adjustment },
    });

    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

emailProvidersRouter.get('/:id/stats', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const startDate = parseDateParam(req.query.startDate);
    const endDate = parseDateParam(req.query.endDate);

    const stats = await emailProviderService.getProviderStats(req.params.id, startDate, endDate);
    return res.json(stats);
  } catch (error) {
    return next(error);
  }
});
