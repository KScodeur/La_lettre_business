import type { WorkerOptions, QueueOptions } from "bullmq";

export const newsletterJobDefaults: QueueOptions["defaultJobOptions"] = {
  attempts: 3,
  backoff: {
    type: "exponential",
    delay: 5000,
  },
  removeOnComplete: {
    age: 3600,
    count: 1000,
  },
  removeOnFail: {
    age: 24 * 3600,
  },
};

export const newsletterWorkerOptions: WorkerOptions = {
  concurrency: 5,
  limiter: {
    max: 100,
    duration: 60_000,
  },
};
