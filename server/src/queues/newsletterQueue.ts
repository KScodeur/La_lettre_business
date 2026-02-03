import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../config.js';
import { prisma } from '../db/prisma.js';
import { sendNewsletterToSubscribers } from '../services/emailService.js';
import { sendAlertToAdmin } from '../services/alertService.js';
import { saveNewsletterHtml } from '../services/newsletterFileService.js';
import { buildNewsletterHtml, type NewsletterJobWithItems } from '../services/newsletterService.js';
import { logger } from '../logger.js';
import { newsletterJobDefaults, newsletterWorkerOptions } from './queueConfig.js';

export const NEWSLETTER_QUEUE = 'newsletter-dispatch';
export const NEWSLETTER_JOB_NAME = 'send-newsletter';

const createConnection = () => {
  if (!config.REDIS_URL) {
    throw new Error('REDIS_URL is not configured');
  }
  return new IORedis(config.REDIS_URL, { maxRetriesPerRequest: null });
};

export const createNewsletterQueue = () => {
  const connection = createConnection();
  const queue = new Queue(NEWSLETTER_QUEUE, {
    connection,
    defaultJobOptions: newsletterJobDefaults,
  });
  return { queue, connection };
};

export const createNewsletterWorker = () => {
  const connection = createConnection();
  const worker = new Worker(
    NEWSLETTER_QUEUE,
    async (job) => {
      const jobId = job.data.jobId as string;
      const newsletterJob = await prisma.newsletterJob.findUnique({
        where: { id: jobId },
        include: { config: true, items: { include: { ad: true, affiliate: true } } },
      });
      if (!newsletterJob) {
        throw new Error('Newsletter job not found');
      }

      // Vérifier que le pays est défini
      if (!newsletterJob.country) {
        throw new Error('Newsletter job has no country');
      }

      await prisma.newsletterJob.update({
        where: { id: jobId },
        data: { status: 'GENERATING' },
      });

      // Construire l'objet conforme au type NewsletterJobWithItems
      const jobWithItems: NewsletterJobWithItems = {
        ...newsletterJob,
        country: newsletterJob.country,
        config: { country: newsletterJob.country },
        items: newsletterJob.items.map((item) => ({
          type: item.type,
          ad: item.ad ? {
            title: item.ad.title,
            body: item.ad.body,
            targetUrl: item.ad.targetUrl,
            ctaText: item.ad.ctaText,
            imageUrl: item.ad.imageUrl,
          } : null,
          affiliate: item.affiliate ? {
            title: item.affiliate.title,
            body: item.affiliate.body,
            targetUrl: item.affiliate.targetUrl,
            ctaText: item.affiliate.ctaText,
            imageUrl: item.affiliate.imageUrl,
          } : null,
        })),
      };

      // Générer le HTML final (sans subscriberId pour la version fichier)
      const htmlContent = await buildNewsletterHtml(jobWithItems);

      // Sauvegarder le fichier HTML AVANT l'envoi
      await saveNewsletterHtml(jobWithItems, htmlContent);

      logger.info({ jobId }, 'Newsletter HTML file saved before sending');

      await prisma.newsletterJob.update({
        where: { id: jobId },
        data: { status: 'SENDING' },
      });

      await sendNewsletterToSubscribers(newsletterJob);

      await prisma.newsletterJob.update({
        where: { id: jobId },
        data: { status: 'SENT', sentAt: new Date() },
      });
    },
    {
      connection,
      ...newsletterWorkerOptions,
    },
  );

  worker.on('completed', async (job) => {
    const jobId = job.data.jobId as string;
    logger.info({ jobId }, 'Newsletter job completed successfully');
  });

  worker.on('failed', async (job, err) => {
    const jobId = job?.data?.jobId as string | undefined;
    logger.error({ err, jobId }, 'Newsletter job failed during worker execution');
    if (!jobId) return;
    const attemptsMade = job.attemptsMade ?? 0;
    const maxAttempts = job.opts.attempts ?? 0;
    if (maxAttempts > 0 && attemptsMade >= maxAttempts) {
      await prisma.newsletterJob.update({
        where: { id: jobId },
        data: { status: 'FAILED' },
      });

      await sendAlertToAdmin(`Newsletter job ${jobId} failed after ${attemptsMade} attempts`);
    }
  });

  return { worker, connection };
};
