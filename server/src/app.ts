import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import path from "path";
import pino from "pino";
import pinoHttp from "pino-http";
import csurf from "csurf";
import { config } from "./config.js";
import { prisma } from "./db/prisma.js";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import { sanitizeBody } from "./middleware/sanitize.js";
import { authRouter } from "./routes/auth.js";
import { adminRouter } from "./routes/admin.js";
import { adsRouter } from "./routes/ads.js";
import { analyticsRouter } from "./routes/analytics.js";
import { emailProvidersRouter } from "./routes/emailProviders.js";
import { affiliatesRouter } from "./routes/affiliates.js";
import { aiRouter } from "./routes/ai.js";
import { checkoutRouter } from "./routes/checkout.js";
import { newslettersRouter } from "./routes/newsletters.js";
import { packsRouter } from "./routes/packs.js";
import { promosRouter } from "./routes/promos.js";
import { subscribersRouter } from "./routes/subscribers.js";
import { templatesRouter } from "./routes/templates.js";
import { uploadsRouter } from "./routes/uploads.js";
import { usersRouter } from "./routes/users.js";
import { webhooksRouter } from "./routes/webhooks.js";
import { requireAdmin, requireAuth } from "./middleware/auth.js";
import { getBullBoardRouter } from "./queues/bullBoard.js";

export const createApp = () => {
  const app = express();
  app.set("trust proxy", 1);

  const resolveRateLimitKey = (req: express.Request) => {
    const header = req.headers.authorization;
    const bearer = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
    const cookieToken =
      typeof req.cookies?.[config.COOKIE_NAME] === "string"
        ? req.cookies[config.COOKIE_NAME]
        : undefined;
    const token = bearer ?? cookieToken;
    if (!token) {
      return ipKeyGenerator(req);
    }
    try {
      const payload = jwt.verify(token, config.JWT_SECRET) as { sub?: string };
      return payload.sub ?? ipKeyGenerator(req);
    } catch {
      return ipKeyGenerator(req);
    }
  };

  app.use(
    cors({
      origin: config.CORS_ORIGIN === "*" ? true : config.CORS_ORIGIN.split(","),
      credentials: true,
    }),
  );
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "https://cdn.tailwindcss.com"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          imgSrc: ["'self'", "data:", "blob:"],
          connectSrc: ["'self'", "http://localhost:3000", "http://localhost:4000"],
        },
      },
    }),
  );
  app.use(compression());
  app.use(cookieParser());
  const logger = pino(
    { level: config.LOG_LEVEL },
    process.env.NODE_ENV === 'development'
      ? pino.transport({
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname,reqId',
            errorLikeObjectKeys: ['err', 'error'],
            errorProps: 'err,error',
          }
        })
      : undefined
  );
  app.use(
    pinoHttp({
      logger,
      genReqId: () => crypto.randomUUID(),
      customSuccessMessage: (req, res) =>
        `${req.method} ${req.url} ${res.statusCode}`,
      customErrorMessage: (req, res) =>
        `${req.method} ${req.url} ${res.statusCode}`,
    }),
  );
  const generalRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1000, // Augmenté de 100 à 1000
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: resolveRateLimitKey,
    skip: (req) => req.path.startsWith("/auth/"),
  });
  const adminRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 300, // Augmenté de 30 à 300
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: resolveRateLimitKey,
  });

  app.use(generalRateLimiter);
  app.use("/webhooks", express.raw({ type: "application/json" }));
  app.use(express.json({ limit: "2mb" }));
  app.use(sanitizeBody);
  const csrfProtection = csurf({
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: config.COOKIE_SECURE,
    },
  });
  app.use((req, res, next) => {
    // Skip CSRF for webhooks, auth routes, CSV import, and admin import token
    const adminImportToken = req.headers["x-admin-import-token"] as string | undefined;
    const isValidAdminToken = config.ADMIN_IMPORT_TOKEN && adminImportToken === config.ADMIN_IMPORT_TOKEN;

    if (req.path.startsWith("/webhooks") ||
        req.path.startsWith("/auth/") ||
        req.path.startsWith("/affiliates/import") ||
        isValidAdminToken) {
      return next();
    }
    return csrfProtection(req, res, next);
  });
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use("/uploads", express.static(uploadsDir));

  // Servir les fichiers statiques du frontend
  const frontendDist = path.resolve(process.cwd(), "../dist");
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));

    // Pour le SPA, renvoyer index.html pour les routes qui ne sont pas des API
    app.get("*", (req, res, next) => {
      // Si c'est une route API, passer au suivant
      if (req.path.startsWith("/auth") ||
          req.path.startsWith("/users") ||
          req.path.startsWith("/admin") ||
          req.path.startsWith("/ads") ||
          req.path.startsWith("/packs") ||
          req.path.startsWith("/checkout") ||
          req.path.startsWith("/promos") ||
          req.path.startsWith("/newsletters") ||
          req.path.startsWith("/subscribers") ||
          req.path.startsWith("/affiliates") ||
          req.path.startsWith("/templates") ||
          req.path.startsWith("/analytics") ||
          req.path.startsWith("/api") ||
          req.path.startsWith("/ai") ||
          req.path.startsWith("/uploads") ||
          req.path.startsWith("/webhooks") ||
          req.path.startsWith("/health") ||
          req.path.startsWith("/readyz")) {
        return next();
      }
      // Sinon, servir index.html pour le SPA
      res.sendFile(path.join(frontendDist, "index.html"));
    });
  }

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
  app.use("/admin", adminRateLimiter, adminRouter);
  const bullBoardRouter = getBullBoardRouter();
  if (bullBoardRouter) {
    app.use("/admin/queues", requireAuth, requireAdmin, adminRateLimiter, bullBoardRouter);
  }
  app.use("/ads", adsRouter);
  app.use("/packs", packsRouter);
  app.use("/checkout", checkoutRouter);
  app.use("/promos", promosRouter);
  app.use("/newsletters", newslettersRouter);
  app.use("/subscribers", subscribersRouter);
  app.use("/affiliates", affiliatesRouter);
  app.use("/templates", templatesRouter);
  app.use("/analytics", analyticsRouter);
  app.use("/api/analytics", analyticsRouter);
  app.use("/api/email-providers", emailProvidersRouter);
  app.use("/ai", aiRouter);
  app.use("/uploads", uploadsRouter);
  app.use("/webhooks", webhooksRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
