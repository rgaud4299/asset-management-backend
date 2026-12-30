import { Redis, RedisOptions } from "ioredis";
import dotenv from "dotenv";

dotenv.config();

const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";

const globalForRedis = global as unknown as { redis?: Redis };

export const redisConnectionOptions: RedisOptions = {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
};

const redis: Redis =
  globalForRedis.redis ??
  new Redis(REDIS_URL, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    enableReadyCheck: true,
  });

redis.on("error", (err) => {
  console.error("[Redis] Connection error:", err.message);
});

redis.on("connect", () => {
  console.log("[Redis] Connected");
});

/**
 * Create a dedicated Redis connection for BullMQ queues/workers.
 * BullMQ requires `maxRetriesPerRequest: null`.
 */
export const createBullMQConnection = (): Redis => {
  const conn = new Redis(REDIS_URL, redisConnectionOptions);
  conn.on("error", (err) => {
    console.error("[BullMQ Redis] Connection error:", err.message);
  });
  return conn;
};

globalForRedis.redis = redis;

export default redis;
