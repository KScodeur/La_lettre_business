import Redis from "ioredis";
import { config } from "../config.js";
import { logger } from "../logger.js";

const CACHE_PREFIX = "llb:newsletter:";
const DEFAULT_TTL = 3600;

let redisClient: Redis | null = null;

if (config.REDIS_URL) {
  redisClient = new Redis(config.REDIS_URL, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    autoResubscribe: true,
  });

  redisClient.on("error", (error) => {
    logger.error({ error }, "Redis cache error");
  });

  redisClient.on("ready", () => {
    logger.info("Redis cache ready");
  });

  redisClient.on("close", () => {
    logger.warn("Redis cache connection closed");
  });
} else {
  logger.debug("Redis cache disabled (REDIS_URL not set)");
}

const buildKey = (key: string) => `${CACHE_PREFIX}${key}`;

export const isCacheAvailable = () => Boolean(redisClient && redisClient.status === "ready");

export const cacheGet = async <T = unknown>(key: string): Promise<T | null> => {
  if (!redisClient) return null;
  const raw = await redisClient.get(buildKey(key));
  if (!raw) return null;

  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    logger.warn({ error, key }, "Unable to parse cached value");
    return null;
  }
};

export const cacheSet = async (key: string, payload: unknown, ttl = DEFAULT_TTL) => {
  if (!redisClient) return;

  const data = JSON.stringify(payload);
  await redisClient.set(buildKey(key), data, "EX", ttl);
};

export const cacheDel = async (key: string) => {
  if (!redisClient) return;
  await redisClient.del(buildKey(key));
};

export const cacheFlush = async () => {
  if (!redisClient) return;
  const keys = await redisClient.keys(`${CACHE_PREFIX}*`);
  if (keys.length === 0) return;
  await redisClient.del(...keys);
};

export { redisClient };
