import { createApp } from "./app.js";
import { config } from "./config.js";
import { prisma } from "./db/prisma.js";
import { createNewsletterWorker } from "./queues/newsletterQueue.js";
import { shutdownBullBoard } from "./queues/bullBoard.js";
import { startNewsletterCron, stopNewsletterCron } from "./jobs/cron.js";
import * as Sentry from "@sentry/node";

const app = createApp();

if (config.SENTRY_DSN) {
  Sentry.init({
    dsn: config.SENTRY_DSN,
    tracesSampleRate: 0.1,
  });
}

const server = app.listen(config.PORT, () => {
  // console.log(`API listening on http://localhost:${config.PORT}`);
});

let workerConnection: { quit: () => Promise<void> } | null = null;
let workerClose: { close: () => Promise<void> } | null = null;
if (config.REDIS_URL) {
  const { worker, connection } = createNewsletterWorker();
  workerConnection = connection;
  workerClose = worker;
}

// Démarrer le cron de génération de newsletters
startNewsletterCron();

const shutdown = async (signal: string) => {
//  console.log(`Received ${signal}, shutting down...`);
  server.close(async () => {
    stopNewsletterCron();
    await shutdownBullBoard();
    if (workerClose) {
      await workerClose.close();
    }
    if (workerConnection) {
      await workerConnection.quit();
    }
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
