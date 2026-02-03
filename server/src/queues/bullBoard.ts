import { Router } from "express";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { createBullBoard } from "@bull-board/api";
import { ExpressAdapter } from "@bull-board/express";
import { config } from "../config.js";
import { createNewsletterQueue } from "./newsletterQueue.js";

let bullBoardRouter: Router | null = null;
let releaseBullBoardConnection: (() => Promise<void>) | null = null;

if (config.REDIS_URL) {
  const { queue, connection } = createNewsletterQueue();
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath("/admin/queues");

  createBullBoard({
    queues: [new BullMQAdapter(queue)],
    serverAdapter,
  });

  const router = Router();
  router.use((req, res, next) => {
    res.setHeader("cache-control", "no-cache, no-store, must-revalidate");
    res.setHeader("pragma", "no-cache");
    res.setHeader("expires", "0");
    next();
  });
  router.use(serverAdapter.getRouter());

  bullBoardRouter = router;
  releaseBullBoardConnection = async () => {
    try {
      await connection.quit();
    } catch (error) {
      // ignore errors on shutdown
    }
  };
}

export const getBullBoardRouter = () => bullBoardRouter;
export const shutdownBullBoard = async () => {
  if (releaseBullBoardConnection) {
    await releaseBullBoardConnection();
  }
};
