import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { z } from "zod";

const cwd = process.cwd();
const baseEnv = path.resolve(cwd, ".env");
const nodeEnv = process.env.NODE_ENV;
const envOverrides = nodeEnv ? [path.resolve(cwd, `.env.${nodeEnv}`)] : [path.resolve(cwd, ".env.development")];

if (fs.existsSync(baseEnv)) {
  dotenv.config({ path: baseEnv });
}
for (const envPath of envOverrides) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: true });
  }
}

const configSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default("7d"),
  PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  LOG_LEVEL: z.string().default("info"),
  COOKIE_SECURE: z.coerce.boolean().default(false),
  COOKIE_NAME: z.string().default("auth_token"),
  REDIS_URL: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  SENDGRID_API_KEY: z.string().optional(),
  NEWSLETTER_TEST_RECIPIENTS: z.string().optional(),
  PUBLIC_ASSET_BASE_URL: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  ADMIN_ALERT_RECIPIENTS: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_SUCCESS_URL: z.string().optional(),
  STRIPE_CANCEL_URL: z.string().optional(),
  ADMIN_IMPORT_TOKEN: z.string().optional(),
  NEWSLETTER_MAX_SLOTS: z.coerce.number().min(1).optional(),
});

export const config = configSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
  PORT: process.env.PORT,
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  LOG_LEVEL: process.env.LOG_LEVEL,
  COOKIE_SECURE: process.env.COOKIE_SECURE,
  COOKIE_NAME: process.env.COOKIE_NAME,
  REDIS_URL: process.env.REDIS_URL,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  SMTP_FROM: process.env.SMTP_FROM,
  SENDGRID_API_KEY: process.env.SENDGRID_API_KEY,
  NEWSLETTER_TEST_RECIPIENTS: process.env.NEWSLETTER_TEST_RECIPIENTS,
  PUBLIC_ASSET_BASE_URL: process.env.PUBLIC_ASSET_BASE_URL,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  SENTRY_DSN: process.env.SENTRY_DSN,
  S3_BUCKET: process.env.S3_BUCKET,
  S3_REGION: process.env.S3_REGION,
  S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY,
  ADMIN_ALERT_RECIPIENTS: process.env.ADMIN_ALERT_RECIPIENTS,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  STRIPE_SUCCESS_URL: process.env.STRIPE_SUCCESS_URL,
  STRIPE_CANCEL_URL: process.env.STRIPE_CANCEL_URL,
  ADMIN_IMPORT_TOKEN: process.env.ADMIN_IMPORT_TOKEN,
  NEWSLETTER_MAX_SLOTS: process.env.NEWSLETTER_MAX_SLOTS,
});
