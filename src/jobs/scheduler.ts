import { getCronQueue } from "./queues";

/**
 * Register BullMQ cron (repeatable) job schedulers.
 * Uses `upsertJobScheduler` (BullMQ v5+) so restarts are idempotent.
 */
export const registerCronJobs = async () => {
  const cronQueue = getCronQueue();

  // Clean up expired OTPs every hour
  await cronQueue.upsertJobScheduler(
    "cleanup-expired-otps-hourly",
    {
      pattern: "0 * * * *",
    },
    {
      name: "cleanup-expired-otps",
      data: { task: "CLEANUP_EXPIRED_OTPS" },
    }
  );

  console.log("[BullMQ] Cron schedulers registered");
};
