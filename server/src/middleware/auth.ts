import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { prisma } from "../db/prisma.js";

export interface AuthPayload {
  sub: string;
  role: "ADMIN" | "ADVERTISER" | "GUEST";
}

export const signToken = (payload: AuthPayload) => {
  return jwt.sign(payload, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
};

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  const bearer = header?.startsWith("Bearer ") ? header.replace("Bearer ", "") : undefined;
  const cookieToken =
    typeof req.cookies?.[config.COOKIE_NAME] === "string"
      ? req.cookies[config.COOKIE_NAME]
      : undefined;
  const token = bearer ?? cookieToken;
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const payload = jwt.verify(token, config.JWT_SECRET) as AuthPayload;
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { status: true },
    });
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (user.status === "BANNED") {
      return res.status(403).json({ message: "Forbidden" });
    }
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ message: "Forbidden" });
  }
  return next();
};

export const requireAdminImport = async (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers["x-admin-import-token"];
  const token = Array.isArray(header) ? header[0] : header;
  if (config.ADMIN_IMPORT_TOKEN && token === config.ADMIN_IMPORT_TOKEN) {
    req.user = { sub: "import-token", role: "ADMIN" };
    return next();
  }

  let authPassed = false;
  await requireAuth(req, res, (err) => {
    if (err) {
      return next(err);
    }
    authPassed = true;
  });
  if (!authPassed || res.headersSent) {
    return;
  }
  return requireAdmin(req, res, next);
};
