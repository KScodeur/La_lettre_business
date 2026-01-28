import nodemailer from 'nodemailer';
import sgMail from '@sendgrid/mail';
import type { Prisma, ProviderType, EmailProvider, EmailSendStatus } from '@prisma/client';
import { config } from '../config.js';
import { prisma } from '../db/prisma.js';
import { logger } from '../logger.js';

const getStartOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const resetDailyCountersIfNeeded = async (
  provider: EmailProvider,
  today: Date,
): Promise<EmailProvider> => {
  if (!provider.lastResetAt || new Date(provider.lastResetAt) < today) {
    const refreshed = await prisma.emailProvider.update({
      where: { id: provider.id },
      data: {
        dailySent: 0,
        lastResetAt: new Date(),
      },
    });
    return refreshed;
  }

  return provider;
};

const providerHasCapacity = (provider: EmailProvider) => {
  if (!provider.dailyLimit) {
    return true;
  }
  return provider.dailySent < provider.dailyLimit;
};

const matchesTargetMetadata = (
  metadata: EmailProvider['metadata'],
  country?: string | null,
  department?: string | null,
) => {
  if (!metadata || typeof metadata !== 'object') {
    return false;
  }

  const payload = metadata as Record<string, unknown>;
  const matchList = (key: string, value?: string | null) => {
    if (!value) return false;
    const target = value.toLowerCase();
    const candidate = payload[key];
    if (typeof candidate === 'string') {
      return candidate.toLowerCase() === target;
    }
    if (Array.isArray(candidate)) {
      return candidate.some((entry) => typeof entry === 'string' && entry.toLowerCase() === target);
    }
    return false;
  };

  const matchSuffix = (baseKey: string, value?: string | null) =>
    matchList(baseKey, value) || matchList(`${baseKey}s`, value);

  return matchSuffix('country', country) || matchSuffix('department', department);
};

export async function getActiveProvider(): Promise<EmailProvider | null> {
  const today = getStartOfToday();
  const providers = await prisma.emailProvider.findMany({
    where: { active: true },
    orderBy: { priority: 'desc' },
  });

  for (const provider of providers) {
    const refreshed = await resetDailyCountersIfNeeded(provider, today);
    if (providerHasCapacity(refreshed)) {
      return refreshed;
    }
  }

  return null;
}

export async function getProviderForJob(jobId: string): Promise<EmailProvider | null> {
  const job = await prisma.newsletterJob.findUnique({
    where: { id: jobId },
    include: { config: true },
  });

  if (!job) {
    return null;
  }

  const country = job.country || job.config?.country;
  const department = job.departmentCode;
  const today = getStartOfToday();

  const providers = await prisma.emailProvider.findMany({
    where: { active: true },
    orderBy: { priority: 'desc' },
  });

  for (const provider of providers) {
    const refreshed = await resetDailyCountersIfNeeded(provider, today);
    if (!providerHasCapacity(refreshed)) {
      continue;
    }

    if (matchesTargetMetadata(refreshed.metadata, country, department)) {
      return refreshed;
    }
  }

  return getActiveProvider();
}

export interface LogData {
  jobId?: string;
  subscriberId?: string;
  providerId: string;
  providerType: ProviderType;
  to: string;
  subject: string;
  status: EmailSendStatus;
  errorMessage?: string;
  errorCode?: string;
  messageId?: string;
}

export async function logEmailSend(data: LogData): Promise<void> {
  await prisma.newsletterSendLog.create({
    data: {
      jobId: data.jobId,
      subscriberId: data.subscriberId,
      providerId: data.providerId,
      providerType: data.providerType,
      to: data.to,
      subject: data.subject,
      status: data.status,
      errorMessage: data.errorMessage,
      errorCode: data.errorCode,
      messageId: data.messageId,
    },
  });
}

const buildErrorCode = (error: unknown) => {
  if (error && typeof error === 'object' && 'code' in error) {
    return (error as Record<string, unknown>).code as string | undefined;
  }
  return undefined;
};

export async function testProviderConnection(providerId: string): Promise<{
  success: boolean;
  message: string;
  response?: any;
}> {
  const provider = await prisma.emailProvider.findUnique({
    where: { id: providerId },
  });

  if (!provider) {
    return { success: false, message: 'Provider not found' };
  }

  try {
    switch (provider.type) {
      case ProviderType.SENDGRID: {
        if (!provider.sendgridApiKey) {
          throw new Error('SendGrid API key missing');
        }

        const fallback = config.SENDGRID_API_KEY;
        sgMail.setApiKey(provider.sendgridApiKey);
        const response = await sgMail.client.request({
          method: 'GET',
          url: '/v3/user/account',
        });
        if (fallback !== undefined) {
          sgMail.setApiKey(fallback);
        }

        return {
          success: true,
          message: 'SendGrid API key validated',
          response: response.body,
        };
      }

      case ProviderType.SMTP:
      case ProviderType.SMTP_RELAY: {
        if (!provider.smtpHost || !provider.smtpPort) {
          throw new Error('SMTP configuration is incomplete');
        }

        const transporter = nodemailer.createTransport({
          host: provider.smtpHost,
          port: provider.smtpPort,
          secure: provider.smtpSecure ?? false,
          auth: provider.smtpUser
            ? {
                user: provider.smtpUser,
                pass: provider.smtpPassword ?? undefined,
              }
            : undefined,
        });

        await transporter.verify();
        return { success: true, message: 'SMTP connection verified' };
      }

      case ProviderType.WEBHOOK: {
        if (!provider.webhookUrl) {
          throw new Error('Webhook URL missing');
        }

        const response = await fetch(provider.webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(provider.webhookHeaders as Record<string, string>),
          },
          body: JSON.stringify({ type: 'ping' }),
        });

        if (!response.ok) {
          throw new Error(`Webhook ping failed with ${response.status}`);
        }

        const payload = await response.text();
        return {
          success: true,
          message: 'Webhook ping succeeded',
          response: payload,
        };
      }

      case ProviderType.EXPORT_ONLY:
        return { success: true, message: 'Export-only provider - no connection needed' };

      default:
        return { success: false, message: `Unsupported provider type: ${provider.type}` };
    }
  } catch (error) {
    logger.error({ providerId, error }, 'provider connection test failed');
    return {
      success: false,
      message: (error instanceof Error ? error.message : 'Unknown error'),
      response: error,
    };
  }
}

export async function handleProviderFailure(providerId: string, error: Error): Promise<EmailProvider | null> {
  const provider = await prisma.emailProvider.findUnique({
    where: { id: providerId },
  });

  if (!provider) {
    return null;
  }

  const metadata =
    typeof provider.metadata === 'object' && provider.metadata !== null
      ? { ...(provider.metadata as Record<string, unknown>) }
      : {};

  const failureCount = ((metadata.failureCount as number) ?? 0) + 1;
  metadata.failureCount = failureCount;
  metadata.lastFailure = {
    at: new Date().toISOString(),
    message: error.message,
    code: buildErrorCode(error),
  };

  if (failureCount >= 5) {
    await prisma.emailProvider.update({
      where: { id: providerId },
      data: { active: false, metadata },
    });
    logger.warn({ providerId, failureCount }, 'email provider deactivated after repeated failures');
    try {
      const { sendAlertToAdmin } = await import('./alertService.js');
      await sendAlertToAdmin(`Provider ${provider.name} désactivé après trop d'échecs: ${error.message}`);
    } catch (alertError) {
      logger.error({ alertError }, 'failed to notify admins about provider deactivation');
    }
  } else {
    await prisma.emailProvider.update({
      where: { id: providerId },
      data: { metadata },
    });
  }

  const nextProvider = await prisma.emailProvider.findFirst({
    where: {
      active: true,
      priority: { lt: provider.priority },
    },
    orderBy: { priority: 'desc' },
  });

  return nextProvider;
}

export async function getProviderStats(
  providerId: string,
  startDate?: Date,
  endDate?: Date,
): Promise<{
  totalSent: number;
  totalDelivered: number;
  totalOpened: number;
  totalClicked: number;
  totalBounced: number;
  totalFailed: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
}> {
  const where: Prisma.NewsletterSendLogWhereInput = { providerId };

  if (startDate || endDate) {
    where.createdAt = {
      ...(startDate ? { gte: startDate } : {}),
      ...(endDate ? { lte: endDate } : {}),
    };
  }

  const [
    totalSent,
    totalDelivered,
    totalOpened,
    totalClicked,
    totalBounced,
    totalFailed,
  ] = await Promise.all([
    prisma.newsletterSendLog.count({ where }),
    prisma.newsletterSendLog.count({ where: { ...where, status: 'DELIVERED' } }),
    prisma.newsletterSendLog.count({ where: { ...where, status: 'OPENED' } }),
    prisma.newsletterSendLog.count({ where: { ...where, status: 'CLICKED' } }),
    prisma.newsletterSendLog.count({ where: { ...where, status: 'BOUNCED' } }),
    prisma.newsletterSendLog.count({ where: { ...where, status: 'FAILED' } }),
  ]);

  const deliveryRate = totalSent ? totalDelivered / totalSent : 0;
  const openRate = totalDelivered ? totalOpened / totalDelivered : 0;
  const clickRate = totalDelivered ? totalClicked / totalDelivered : 0;

  return {
    totalSent,
    totalDelivered,
    totalOpened,
    totalClicked,
    totalBounced,
    totalFailed,
    deliveryRate,
    openRate,
    clickRate,
  };
}

export const emailProviderService = {
  getActiveProvider,
  getProviderForJob,
  testProviderConnection,
  logEmailSend,
  handleProviderFailure,
  getProviderStats,
};
