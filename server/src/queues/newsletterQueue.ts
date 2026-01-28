import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../config.js';
import { prisma } from '../db/prisma.js';
import { sendNewsletterToSubscribers } from '../services/emailService.js';
import { sendAlertToAdmin } from '../services/alertService.js';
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
