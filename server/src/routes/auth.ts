import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import rateLimit from "express-rate-limit";
import csurf from "csurf";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { config } from "../config.js";
import { requireAuth, signToken } from "../middleware/auth.js";

export const authRouter = Router();

const csrfProtection = csurf({
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  },
});

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many login attempts. Please try again later." },
});

const authCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: config.COOKIE_SECURE,
  path: "/",
};

authRouter.get("/csrf", csrfProtection, (req, res) => {
  const token = req.csrfToken();
  return res.json({ csrfToken: token });
});

authRouter.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const payload = authSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: payload.email } });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(payload.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = signToken({ sub: user.id, role: user.role });
    res.cookie(config.COOKIE_NAME, token, authCookieOptions);
    return res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        credits: user.credits,
      },
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/register", async (req, res, next) => {
  try {
    const payload = authSchema.extend({ name: z.string().min(2) }).parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: payload.email } });
    if (existing) {
      return res.status(409).json({ message: "Email already in use" });
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);
    const user = await prisma.user.create({
      data: {
        email: payload.email,
        name: payload.name,
        passwordHash,
      },
    });

    const token = signToken({ sub: user.id, role: user.role });
    res.cookie(config.COOKIE_NAME, token, authCookieOptions);
    return res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        credits: user.credits,
      },
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(config.COOKIE_NAME, { path: "/" });
  res.status(204).send();
});

authRouter.post("/refresh", requireAuth, (req, res) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const token = signToken({ sub: req.user.sub, role: req.user.role });
  res.cookie(config.COOKIE_NAME, token, authCookieOptions);
  return res.json({ status: "ok" });
});

authRouter.post("/request-reset", loginLimiter, async (req, res, next) => {
  try {
    const payload = z.object({ email: z.string().email() }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: payload.email } });
    if (!user) {
      return res.json({ status: "ok" });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    return res.json({ status: "ok", token: rawToken });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/reset", loginLimiter, async (req, res, next) => {
  try {
    const payload = z
      .object({
        token: z.string().min(10),
        password: z.string().min(8),
      })
      .parse(req.body);

    const tokenHash = crypto.createHash("sha256").update(payload.token).digest("hex");
    const record = await prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!record) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return res.json({ status: "ok" });
  } catch (error) {
    return next(error);
  }
});
