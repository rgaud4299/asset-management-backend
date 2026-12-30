import { Worker, Job } from "bullmq";
import prisma from "../config/prisma";
import { createBullMQConnection } from "../config/redis";
import {
  QUEUE_NAMES,
  NotificationJobData,
  EmailJobData,
  CronJobData,
} from "./queues";
import {
  sendPushToUser,
  sendPushToTopic,
} from "../service/notification.service";
import {
  sendOtpEmail,
  sendResetPasswordEmail,
  sendEmail,
} from "../service/email.service";

const workers: Worker[] = [];

const handleNotificationJob = async (job: Job<NotificationJobData>) => {
  const { userId, userIds, topic, title, body, type = "INFO", data, saveToDb = true } = job.data;

  if (topic) {
    await sendPushToTopic(topic, { title, body, data });
    return;
  }

  const targets = userIds?.length ? userIds : userId ? [userId] : [];
  if (!targets.length) return;

  for (const targetUserId of targets) {
    if (saveToDb) {
      await prisma.notification.create({
        data: {
          userId: targetUserId,
          title,
          body,
          type,
          data: data || undefined,
        },
      });
    }

    await sendPushToUser(targetUserId, { title, body, data });
  }
};

const handleEmailJob = async (job: Job<EmailJobData>) => {
  const { type, to, otp, resetLink, subject, html } = job.data;

  if (type === "OTP" && otp) {
    await sendOtpEmail(to, otp);
    return;
  }

  if (type === "RESET_PASSWORD" && resetLink) {
    await sendResetPasswordEmail(to, resetLink);
    return;
  }

  if (type === "CUSTOM" && subject && html) {
    await sendEmail({ to, subject, html });
  }
};

const handleCronJob = async (job: Job<CronJobData>) => {
  const { task } = job.data;

  if (task === "CLEANUP_EXPIRED_OTPS") {
    const result = await prisma.user.updateMany({
      where: {
        otpExpiry: { lt: new Date() },
        emailOtp: { not: null },
      },
      data: {
        emailOtp: null,
        otpExpiry: null,
      },
    });
    console.log(
      `[Cron: CLEANUP_EXPIRED_OTPS] Cleared ${result.count} expired OTP(s)`
    );
  }
};

export const startWorkers = () => {
  const notificationWorker = new Worker<NotificationJobData>(
    QUEUE_NAMES.NOTIFICATION,
    handleNotificationJob,
    {
      connection: createBullMQConnection(),
      concurrency: 5,
    }
  );

  const emailWorker = new Worker<EmailJobData>(
    QUEUE_NAMES.EMAIL,
    handleEmailJob,
    {
      connection: createBullMQConnection(),
      concurrency: 5,
    }
  );

  const cronWorker = new Worker<CronJobData>(
    QUEUE_NAMES.CRON,
    handleCronJob,
    {
      connection: createBullMQConnection(),
      concurrency: 1,
    }
  );

  for (const worker of [notificationWorker, emailWorker, cronWorker]) {
    worker.on("completed", (job) => {
      console.log(`[BullMQ] Job completed: ${worker.name} #${job.id}`);
    });
    worker.on("failed", (job, err) => {
      console.error(
        `[BullMQ] Job failed: ${worker.name} #${job?.id}`,
        err.message
      );
    });
    workers.push(worker);
  }

  console.log("[BullMQ] Workers started (notification, email, cron)");
  return workers;
};

export const closeWorkers = async () => {
  await Promise.all(workers.map((w) => w.close()));
  workers.length = 0;
};
