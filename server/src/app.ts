import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import { prisma } from "./db/prisma.js";
import { authRouter } from "./routes/auth.js";
import { adminRouter } from "./routes/admin.js";
import { adsRouter } from "./routes/ads.js";
import { analyticsRouter } from "./routes/analytics.js";
import { affiliatesRouter } from "./routes/affiliates.js";
import { checkoutRouter } from "./routes/checkout.js";
import { newslettersRouter } from "./routes/newsletters.js";
import { packsRouter } from "./routes/packs.js";
import { promosRouter } from "./routes/promos.js";
import { usersRouter } from "./routes/users.js";
import { webhooksRouter } from "./routes/webhooks.js";

export const createApp = () => {
  const app = express();
  app.set("trust proxy", 1);

  app.use(
    cors({
      origin: config.CORS_ORIGIN === "*" ? true : config.CORS_ORIGIN.split(","),
      credentials: true,
    }),
  );
  app.use(helmet());
  app.use(compression());
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 100,
      standardHeaders: "draft-7",
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: "2mb" }));
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = Date.now() - start;
      console.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
    });
    next();
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/readyz", async (_req, res, next) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: "ready" });
    } catch (error) {
      next(error);
    }
  });

  app.use("/auth", authRouter);
  app.use("/users", usersRouter);
  app.use("/admin", adminRouter);
  app.use("/ads", adsRouter);
  app.use("/packs", packsRouter);
  app.use("/checkout", checkoutRouter);
  app.use("/promos", promosRouter);
  app.use("/newsletters", newslettersRouter);
  app.use("/affiliates", affiliatesRouter);
  app.use("/analytics", analyticsRouter);
  app.use("/webhooks", webhooksRouter);

  app.use((_req, res) => {
    res.status(404).json({ message: "Not found" });
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  });

  return app;
};
