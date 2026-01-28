import nodemailer from 'nodemailer';
import sgMail from '@sendgrid/mail';
import type { Subscriber } from '@prisma/client';
import { config } from '../config.js';
import { prisma } from '../db/prisma.js';
import { logger } from '../logger.js';
import { buildNewsletterHtml, type NewsletterJobWithItems } from './newsletterService.js';
import { buildPublicUrl } from '../utils/publicUrl.js';

const defaultFromAddress = config.SMTP_FROM ?? 'noreply@yourdomain.com';

export interface EmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  substitutions?: Record<string, string>;
  customArgs?: Record<string, string>;
  from?: string;
}

export type EmailProviderType = 'SENDGRID' | 'SMTP' | 'EXPORT_ONLY' | 'WEBHOOK';

export interface SendEmailResult {
  success: true;
  providerId: string;
  providerName: string;
  providerType: EmailProviderType;
  messageId?: string;
  rawResponse?: unknown;
}

interface TestConnectionResult {
  success: boolean;
  message: string;
  response?: unknown;
}

interface EmailProviderConfig {
  id: string;
  name: string;
  type: EmailProviderType;
  priority: number;
  from?: string;
  sendgridApiKey?: string;
  smtp?: {
    host: string;
    port: number;
    secure: boolean;
    auth?: {
      user: string;
      pass: string;
    };
  };
  webhook?: {
    url: string;
    headers?: Record<string, string>;
  };
}

export interface EmailAdapter {
  send(params: EmailParams): Promise<{ messageId?: string; rawResponse?: unknown }>;
  testConnection(): Promise<TestConnectionResult>;
}

if (config.SENDGRID_API_KEY) {
  sgMail.setApiKey(config.SENDGRID_API_KEY);
}

class SendGridAdapter implements EmailAdapter {
  constructor(private apiKey: string) {
    sgMail.setApiKey(this.apiKey);
  }

  async send(params: EmailParams) {
    const msg: Parameters<typeof sgMail.send>[0] = {
      to: params.to,
      from: params.from ?? defaultFromAddress,
      subject: params.subject,
      html: params.html,
      text: params.text,
      substitutions: params.substitutions,
      customArgs: params.customArgs,
      trackingSettings: {
        clickTracking: { enable: true },
        openTracking: { enable: true },
      },
    };

    const result = await sgMail.send(msg);
    const candidate = Array.isArray(result) ? result[0] : result;
    const messageId = candidate?.headers?.['x-message-id'] as string | undefined;
    return { messageId, rawResponse: result };
  }

  async testConnection() {
    const response = await sgMail.request({
      method: 'GET',
      url: '/v3/user/account',
    });
    return {
      success: true,
      message: 'SendGrid account access verified',
      response,
    };
  }
}

class SmtpAdapter implements EmailAdapter {
  private transporter: nodemailer.Transporter;

  constructor(config: nodemailer.TransportOptions) {
    this.transporter = nodemailer.createTransport(config);
  }

  async send(params: EmailParams) {
    const result = await this.transporter.sendMail({
      from: params.from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    return {
      messageId: result.messageId,
      rawResponse: result,
    };
  }

  async testConnection() {
    await this.transporter.verify();
    return {
      success: true,
      message: 'SMTP connection successful',
    };
  }
}

class ExportOnlyAdapter implements EmailAdapter {
  async send(params: EmailParams) {
    return {
      rawResponse: { html: params.html, exported: true },
    };
  }

  async testConnection() {
    return {
      success: true,
      message: 'Export only adapter - no outbound connection required',
    };
  }
}

class WebhookAdapter implements EmailAdapter {
  constructor(private url: string, private headers?: Record<string, string>) {}

  async send(params: EmailParams) {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.headers ?? {}),
      },
      body: JSON.stringify(params),
    });

    const text = await response.text();
    let payload: unknown;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }

    return {
      messageId: response.headers.get('x-message-id') ?? undefined,
      rawResponse: payload,
    };
  }

  async testConnection() {
    const response = await fetch(this.url, {
      method: 'HEAD',
      headers: this.headers,
    });

    if (!response.ok) {
      throw new Error(`Webhook responded with ${response.status}`);
    }

    return {
      success: true,
      message: 'Webhook reachable',
    };
  }
}

function createAdapter(provider: EmailProviderConfig): EmailAdapter {
  switch (provider.type) {
    case 'SENDGRID':
      if (!provider.sendgridApiKey) {
        throw new Error('SendGrid provider missing API key');
      }
      return new SendGridAdapter(provider.sendgridApiKey);
    case 'SMTP':
      if (!provider.smtp) {
        throw new Error('SMTP provider missing configuration');
      }
      return new SmtpAdapter({
        host: provider.smtp.host,
        port: provider.smtp.port,
        secure: provider.smtp.secure,
        auth: provider.smtp.auth,
      });
    case 'WEBHOOK':
      if (!provider.webhook?.url) {
        throw new Error('Webhook provider missing URL');
      }
      return new WebhookAdapter(provider.webhook.url, provider.webhook.headers);
    case 'EXPORT_ONLY':
      return new ExportOnlyAdapter();
    default:
      throw new Error(`Unknown provider type: ${provider.type}`);
  }
}

const buildConfiguredProviders = (): EmailProviderConfig[] => {
  const providers: EmailProviderConfig[] = [];

  if (config.SENDGRID_API_KEY) {
    providers.push({
      id: 'sendgrid',
      name: 'SendGrid',
      type: 'SENDGRID',
      priority: 3,
      from: config.SMTP_FROM ?? defaultFromAddress,
      sendgridApiKey: config.SENDGRID_API_KEY,
    });
  }

  if (config.SMTP_HOST && config.SMTP_PORT) {
    providers.push({
      id: 'smtp',
      name: 'SMTP',
      type: 'SMTP',
      priority: 2,
      from: config.SMTP_FROM ?? defaultFromAddress,
      smtp: {
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_PORT === 465,
        auth: config.SMTP_USER
          ? {
              user: config.SMTP_USER,
              pass: config.SMTP_PASS ?? '',
            }
          : undefined,
      },
    });
  }

  if (!providers.length) {
    providers.push({
      id: 'export-only',
      name: 'Export only',
      type: 'EXPORT_ONLY',
      priority: 0,
      from: defaultFromAddress,
    });
  }

  return providers.sort((a, b) => b.priority - a.priority);
};

export async function sendEmailWithProvider(
  params: EmailParams,
  preferredProviderId?: string,
): Promise<SendEmailResult> {
  const providers = buildConfiguredProviders();

  if (!providers.length) {
    throw new Error('No email providers configured');
  }

  const orderedProviders = [...providers];

  if (preferredProviderId) {
    const preferredIndex = orderedProviders.findIndex((provider) => provider.id === preferredProviderId);
    if (preferredIndex > 0) {
      const [preferred] = orderedProviders.splice(preferredIndex, 1);
      orderedProviders.unshift(preferred);
    }
  }

  let lastError: Error | null = null;

  for (const provider of orderedProviders) {
    const adapter = createAdapter(provider);
    try {
      const result = await adapter.send({
        ...params,
        from: params.from ?? provider.from ?? defaultFromAddress,
      });

      logger.debug(
        { providerId: provider.id, providerName: provider.name, providerType: provider.type },
        'email sent via provider',
      );

      return {
        success: true,
        providerId: provider.id,
        providerName: provider.name,
        providerType: provider.type,
        messageId: result.messageId,
        rawResponse: result.rawResponse,
      };
    } catch (error) {
      const normalizedError = error instanceof Error ? error : new Error(String(error));
      lastError = normalizedError;
      logger.warn(
        { providerId: provider.id, providerName: provider.name, error: normalizedError },
        'email provider failed, trying next one',
      );
    }
  }

  throw lastError ?? new Error('All configured email providers failed');
}

export const sendEmail = async (params: EmailParams) => {
  return sendEmailWithProvider(params);
};

const appendFooter = (html: string, footer: string) => {
  if (html.includes('</body>')) {
    return html.replace('</body>', `${footer}</body>`);
  }
  return `${html}${footer}`;
};

const appendTrackingPixel = (html: string, pixelUrl: string) => {
  const tracker = `<img src="${pixelUrl}" width="1" height="1" style="display:block;max-height:1px;min-width:1px;margin:0;padding:0;border:none;" alt="" />`;
  if (html.includes('</body>')) {
    return html.replace('</body>', `${tracker}</body>`);
  }
  return `${html}${tracker}`;
};

export const sendNewsletterToSubscriber = async (
  subscriber: Subscriber,
  job: NewsletterJobWithItems,
) => {
  if (subscriber.status !== 'ACTIVE') {
    return;
  }

  const unsubscribeLink = buildPublicUrl(`/subscribers/unsubscribe/${subscriber.unsubscribeToken}`);
  const baseHtml = await buildNewsletterHtml(job, subscriber.id);
  const footer = `
    <div style="margin-top:16px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      <p style="margin:0;">Vous ne souhaitez plus recevoir nos emails ?
        <a href="${unsubscribeLink}" style="color:#64748b;">Se désabonner</a>
      </p>
    </div>
  `;
  const baseWithFooter = appendFooter(baseHtml, footer);
  const finalHtml = appendTrackingPixel(
    baseWithFooter,
    buildPublicUrl(`/analytics/open/${subscriber.id}/${job.id}`),
  );

  const sendResult = await sendEmailWithProvider({
    to: subscriber.email,
    subject: `Business 2.0 Newsletter - ${job.config.country}`,
    html: finalHtml,
    customArgs: {
      subscriber_id: subscriber.id,
      job_id: job.id,
    },
  });

  logger.debug(
    { subscriber: subscriber.email, providerId: sendResult.providerId },
    'newsletter email delivered',
  );

  await prisma.subscriber.update({
    where: { id: subscriber.id },
    data: {
      emailsSent: { increment: 1 },
    },
  });
};

export const sendNewsletterToSubscribers = async (job: NewsletterJobWithItems) => {
  const whereClause: { status: string; country?: string; department?: string } = { status: 'ACTIVE' };

  if (job.country) {
    whereClause.country = job.country;
  }

  if (job.departmentCode) {
    whereClause.department = job.departmentCode;
  }

  const subscribers = await prisma.subscriber.findMany({
    where: whereClause,
  });

  logger.info(
    `Sending newsletter ${job.id} to ${subscribers.length} subscribers (country: ${job.country}, department: ${job.departmentCode})`,
  );

  const errors: Error[] = [];
  for (const subscriber of subscribers) {
    try {
      await sendNewsletterToSubscriber(subscriber, job);
    } catch (error) {
      const normalizedError = error instanceof Error ? error : new Error(String(error));
      logger.error(
        { email: subscriber.email, jobId: job.id, error: normalizedError },
        'Failed to send newsletter to subscriber',
      );
      errors.push(normalizedError);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Failing to send to ${errors.length} subscriber(s)`);
  }

  logger.info(`Newsletter ${job.id} sent to ${subscribers.length}/${subscribers.length} subscribers`);

  return { sentCount: subscribers.length, total: subscribers.length };
};
