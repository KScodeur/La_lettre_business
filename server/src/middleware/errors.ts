import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import * as Sentry from "@sentry/node";

export class ApiError extends Error {
  status: number;
  details?: Record<string, unknown>;

  constructor(status: number, message: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({ message: "Not found", requestId: req.id });
};

export const errorHandler = (err: Error, req: Request, res: Response, _next: NextFunction) => {
  const isProd = process.env.NODE_ENV === "production";
  if ((err as { code?: string }).code === "EBADCSRFTOKEN") {
    return res.status(403).json({
      message: "Invalid CSRF token",
      requestId: req.id,
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      message: "Invalid payload",
      issues: err.issues,
      requestId: req.id,
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      message: err.message,
      details: err.details,
      requestId: req.id,
    });
  }

  if (Sentry.getClient()) {
    Sentry.captureException(err);
  }
  req.log.error({ err }, "Unhandled error");
  const response: Record<string, unknown> = { message: "Internal server error", requestId: req.id };
  if (!isProd) {
    response.details = { error: err.message };
  }
  return res.status(500).json(response);
};
