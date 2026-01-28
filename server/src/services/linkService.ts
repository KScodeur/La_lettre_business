import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { buildPublicUrl } from "../utils/publicUrl.js";

const TRACK_ID_LENGTH = 8;
const MAX_ATTEMPTS = 5;

const createTrackId = () => crypto.randomBytes(TRACK_ID_LENGTH).toString("hex");

export const generateTrackedLink = async (
  originalUrl: string,
  subscriberId: string,
  jobId: string,
) => {
  const resolvedUrl = originalUrl?.trim() || "#";
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const trackId = createTrackId();
    try {
      await prisma.trackedLink.create({
        data: {
          id: trackId,
          originalUrl: resolvedUrl,
          subscriberId,
          jobId,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      return buildPublicUrl(`/analytics/l/${trackId}`);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        attempt < MAX_ATTEMPTS - 1
      ) {
        continue;
      }
      throw error;
    }
  }
  throw new Error("Unable to generate a unique tracked link");
};

export const resolveTrackedLink = async (trackId: string) => {
  return prisma.trackedLink.findUnique({
    where: { id: trackId },
  });
};
