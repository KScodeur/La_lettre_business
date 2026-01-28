import { config } from '../config.js';
import { prisma } from '../db/prisma.js';
import { NewsletterJob } from '@prisma/client';
import { generateTrackedLink } from './linkService.js';
import { renderTemplate } from '../templates/renderTemplate.js';

export type NewsletterJobWithItems = NewsletterJob & {
  country: string;
  departmentCode: string | null;
  config: { country: string };
  items: Array<{
    type: 'CLIENT' | 'AFFILIATE';
    ad?: {
      title: string;
      body: string;
      targetUrl: string | null;
      ctaText: string | null;
      imageUrl?: string | null;
    } | null;
    affiliate?: {
      title: string;
      body: string;
      targetUrl: string;
      ctaText: string;
      imageUrl?: string | null;
    } | null;
  }>;
};

type TemplateItem = {
  title: string;
  body: string;
  link: string;
  cta: string;
  imageUrl: string | null;
  type: 'CLIENT' | 'AFFILIATE';
};

const resolveAssetUrl = (url?: string | null) => {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/') && config.PUBLIC_ASSET_BASE_URL) {
    return `${config.PUBLIC_ASSET_BASE_URL}${url}`;
  }
  return url;
};

const buildItemPayload = async (item: NewsletterJobWithItems['items'][number], subscriberId: string | undefined, jobId: string) => {
  const payload = item.type === 'CLIENT' ? item.ad : item.affiliate;
  if (!payload) return null;
  const cta = payload.ctaText ?? 'En savoir plus';
  const originalLink = payload.targetUrl ?? '#';
  const link =
    subscriberId && originalLink !== '#'
      ? await generateTrackedLink(originalLink, subscriberId, jobId)
      : originalLink;
  return {
    title: payload.title,
    body: payload.body,
    link,
    cta,
    imageUrl: resolveAssetUrl(payload.imageUrl),
    type: item.type,
  } satisfies TemplateItem;
};

const renderDefaultNewsletterHtml = (items: TemplateItem[], job: NewsletterJobWithItems) => {
  const itemsHtml = items
    .map(
      (payload) => `
      <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:12px;">
        <h3 style="margin:0 0 8px;font-size:16px;">${payload.title}</h3>
        <p style="margin:0 0 12px;font-size:14px;color:#334155;">${payload.body}</p>
        ${payload.imageUrl ? `<div style="margin:0 0 12px;"><img src="${payload.imageUrl}" alt="" style="width:100%;height:auto;border-radius:10px;display:block;" /></div>` : ''}
        <a href="${payload.link}" style="display:inline-block;padding:8px 12px;background:#4F46E5;color:#fff;text-decoration:none;border-radius:6px;">${payload.cta}</a>
      </div>
    `,
    )
    .join('');

  return `
    <div style="font-family:Inter, sans-serif;background:#f8fafc;padding:24px;">
      <h2 style="margin:0 0 16px;">Newsletter Business 2.0 - ${job.config.country}</h2>
      ${itemsHtml}
    </div>
  `;
};

export const buildNewsletterHtml = async (job: NewsletterJobWithItems, subscriberId?: string) => {
  const payloads = (
    await Promise.all(job.items.map((item) => buildItemPayload(item, subscriberId, job.id)))
  ).filter((item): item is TemplateItem => Boolean(item));

  const defaultHtml = renderDefaultNewsletterHtml(payloads, job);

  const activeTemplate = await prisma.newsletterTemplate.findFirst({
    where: { isActive: true },
  });

  if (!activeTemplate) {
    return defaultHtml;
  }

  try {
    return renderTemplate(activeTemplate.html, {
      job: {
        id: job.id,
        scheduledAt: job.scheduledAt,
        status: job.status,
        config: job.config,
      },
      items: payloads,
      content: defaultHtml,
      subscriberId,
    });
  } catch (error) {
    return defaultHtml;
  }
};
