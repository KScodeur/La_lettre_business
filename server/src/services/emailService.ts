import sgMail from '@sendgrid/mail';
import type { Subscriber } from '@prisma/client';
import { config } from '../config.js';
import { prisma } from '../db/prisma.js';
import { logger } from '../logger.js';
import { buildNewsletterHtml, type NewsletterJobWithItems } from './newsletterService.js';
import { buildPublicUrl } from '../utils/publicUrl.js';

if (config.SENDGRID_API_KEY) {
  sgMail.setApiKey(config.SENDGRID_API_KEY);
}

export interface EmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  substitutions?: Record<string, string>;
  customArgs?: Record<string, string>;
}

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

export const sendEmail = async (params: EmailParams) => {
  if (!config.SENDGRID_API_KEY) {
    throw new Error('SENDGRID_API_KEY not configured');
  }

  const msg = {
    to: params.to,
    from: config.SMTP_FROM || 'noreply@yourdomain.com',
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

  await sgMail.send(msg);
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

  await sendEmail({
    to: subscriber.email,
    subject: `Business 2.0 Newsletter - ${job.config.country}`,
    html: finalHtml,
    customArgs: {
      subscriber_id: subscriber.id,
      job_id: job.id,
    },
  });

  await prisma.subscriber.update({
    where: { id: subscriber.id },
    data: {
      emailsSent: { increment: 1 },
    },
  });
};

export const sendNewsletterToSubscribers = async (job: NewsletterJobWithItems) => {
  // Filtrer les abonnés par pays et département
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

  logger.info(`Sending newsletter ${job.id} to ${subscribers.length} subscribers (country: ${job.country}, department: ${job.departmentCode})`);

  const errors: Error[] = [];
  for (const subscriber of subscribers) {
    try {
      await sendNewsletterToSubscriber(subscriber, job);
    } catch (error) {
      logger.error(
        { email: subscriber.email, jobId: job.id, error },
        "Failed to send newsletter to subscriber",
      );
      if (error instanceof Error) {
        errors.push(error);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Failing to send to ${errors.length} subscriber(s)`);
  }

  logger.info(`Newsletter ${job.id} sent to ${subscribers.length}/${subscribers.length} subscribers`);

  return { sentCount: subscribers.length, total: subscribers.length };
};
