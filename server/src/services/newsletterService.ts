import { config } from "../config.js";
import { NewsletterJob } from "@prisma/client";
import { sendMail } from "./mailer.js";

type NewsletterJobWithItems = NewsletterJob & {
  config: { country: string };
  items: Array<{
    type: "CLIENT" | "AFFILIATE";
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

const resolveAssetUrl = (url?: string | null) => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/") && config.PUBLIC_ASSET_BASE_URL) {
    return `${config.PUBLIC_ASSET_BASE_URL}${url}`;
  }
  return url;
};

export const buildNewsletterHtml = (job: NewsletterJobWithItems) => {
  const itemsHtml = job.items
    .map((item) => {
      const payload = item.type === "CLIENT" ? item.ad : item.affiliate;
      if (!payload) return "";
      const cta = payload.ctaText ?? "En savoir plus";
      const link = payload.targetUrl ?? "#";
      const imageSrc = resolveAssetUrl(payload.imageUrl);
      return `
        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:12px;">
          <h3 style="margin:0 0 8px;font-size:16px;">${payload.title}</h3>
          <p style="margin:0 0 12px;font-size:14px;color:#334155;">${payload.body}</p>
          ${imageSrc ? `<div style="margin:0 0 12px;"><img src="${imageSrc}" alt="" style="width:100%;height:auto;border-radius:10px;display:block;" /></div>` : ""}
          <a href="${link}" style="display:inline-block;padding:8px 12px;background:#4F46E5;color:#fff;text-decoration:none;border-radius:6px;">${cta}</a>
        </div>
      `;
    })
    .join("");

  return `
    <div style="font-family:Inter, sans-serif;background:#f8fafc;padding:24px;">
      <h2 style="margin:0 0 16px;">Newsletter Business 2.0 - ${job.config.country}</h2>
      ${itemsHtml}
    </div>
  `;
};

export const sendNewsletterEmail = async (job: NewsletterJobWithItems) => {
  const recipients = config.NEWSLETTER_TEST_RECIPIENTS?.split(",").map((email) => email.trim());
  if (!recipients || recipients.length === 0) {
    throw new Error("NEWSLETTER_TEST_RECIPIENTS not configured");
  }

  const html = buildNewsletterHtml(job);
  await sendMail({
    from: config.SMTP_FROM,
    to: recipients,
    subject: `Business 2.0 Newsletter - ${job.config.country}`,
    html,
  });
};
