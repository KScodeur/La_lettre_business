import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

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

  req.log.error({ err }, "Unhandled error");
  return res.status(500).json({ message: "Internal server error", requestId: req.id });
};
