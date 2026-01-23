import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config.js";
import { prisma } from "../db/prisma.js";
import { sendNewsletterEmail } from "../services/newsletterService.js";

export const NEWSLETTER_QUEUE = "newsletter-dispatch";

const createConnection = () => {
  if (!config.REDIS_URL) {
    throw new Error("REDIS_URL is not configured");
  }
  return new IORedis(config.REDIS_URL, { maxRetriesPerRequest: null });
};

export const createNewsletterQueue = () => {
  const connection = createConnection();
  const queue = new Queue(NEWSLETTER_QUEUE, { connection });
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
        throw new Error("Newsletter job not found");
      }

      await prisma.newsletterJob.update({
        where: { id: jobId },
        data: { status: "SENDING" },
      });

      await sendNewsletterEmail(newsletterJob);

      await prisma.newsletterJob.update({
        where: { id: jobId },
        data: { status: "SENT", sentAt: new Date() },
      });
    },
    { connection },
  );

  worker.on("failed", async (job) => {
    const jobId = job?.data?.jobId as string | undefined;
    if (!jobId) return;
    await prisma.newsletterJob.update({
      where: { id: jobId },
      data: { status: "FAILED" },
    });
  });

  return { worker, connection };
};
