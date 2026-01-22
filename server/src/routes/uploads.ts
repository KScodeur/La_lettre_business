import { Router } from "express";
import { z } from "zod";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "../config.js";
import { requireAuth } from "../middleware/auth.js";

export const uploadsRouter = Router();

const uploadSchema = z.object({
  dataUrl: z.string().min(10),
  filename: z.string().optional(),
});

const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const ensureUploadsDir = (dir: string) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

uploadsRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    const payload = uploadSchema.parse(req.body);
    const match = payload.dataUrl.match(/^data:(.+);base64,(.*)$/);
    if (!match) {
      return res.status(400).json({ message: "Invalid data URL" });
    }

    const [, mimeType, base64Data] = match;
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return res.status(400).json({ message: "Unsupported file type" });
    }
    const fileSize = Buffer.byteLength(base64Data, "base64");
    if (fileSize > MAX_UPLOAD_SIZE_BYTES) {
      return res.status(400).json({ message: "File too large" });
    }
    const extension = mimeType.split("/")[1] || "bin";
    const safeName = payload.filename?.replace(/[^a-zA-Z0-9._-]/g, "") || "";
    const fileName = safeName || `${crypto.randomUUID()}.${extension}`;
    const uploadsDir = path.resolve(process.cwd(), "uploads");
    ensureUploadsDir(uploadsDir);

    const filePath = path.join(uploadsDir, fileName);
    fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));

    return res.status(201).json({ url: `/uploads/${fileName}` });
  } catch (error) {
    return next(error);
  }
});

uploadsRouter.post("/presign", requireAuth, async (req, res, next) => {
  try {
    const payload = z
      .object({
        filename: z.string().min(1),
        contentType: z.string().min(3),
      })
      .parse(req.body);

    if (!ALLOWED_MIME_TYPES.has(payload.contentType)) {
      return res.status(400).json({ message: "Unsupported file type" });
    }
    if (
      !config.S3_BUCKET ||
      !config.S3_REGION ||
      !config.S3_ACCESS_KEY_ID ||
      !config.S3_SECRET_ACCESS_KEY
    ) {
      return res.status(400).json({ message: "S3 not configured" });
    }

    const client = new S3Client({
      region: config.S3_REGION,
      credentials: {
        accessKeyId: config.S3_ACCESS_KEY_ID,
        secretAccessKey: config.S3_SECRET_ACCESS_KEY,
      },
    });

    const key = `${crypto.randomUUID()}-${payload.filename}`;
    const command = new PutObjectCommand({
      Bucket: config.S3_BUCKET,
      Key: key,
      ContentType: payload.contentType,
    });
    const url = await getSignedUrl(client, command, { expiresIn: 300 });
    return res.json({ url, key });
  } catch (error) {
    return next(error);
  }
});
