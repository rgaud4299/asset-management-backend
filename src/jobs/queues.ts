import { Queue } from "bullmq";
import { createBullMQConnection } from "../config/redis";

export const QUEUE_NAMES = {
  NOTIFICATION: "notification-queue",
  EMAIL: "email-queue",
  CRON: "cron-queue",
} as const;

export interface NotificationJobData {
  userId?: string;
  userIds?: string[];
  topic?: string;
  title: string;
  body: string;
  type?: "INFO" | "WARNING" | "ALERT" | "MAINTENANCE" | "ASSIGNMENT";
  data?: Record<string, string>;
  saveToDb?: boolean;
}

export interface EmailJobData {
  type: "OTP" | "RESET_PASSWORD" | "CUSTOM";
  to: string;
  otp?: string;
  resetLink?: string;
  subject?: string;
  html?: string;
}

export interface CronJobData {
  task: "CLEANUP_EXPIRED_OTPS";
}

const defaultJobOptions = {
  attempts: 3,
  backoff: {
    type: "exponential" as const,
    delay: 2000,
  },
  removeOnComplete: 100,
  removeOnFail: 200,
};

let notificationQueue: Queue<NotificationJobData> | null = null;
let emailQueue: Queue<EmailJobData> | null = null;
let cronQueue: Queue<CronJobData> | null = null;

export const getNotificationQueue = (): Queue<NotificationJobData> => {
  if (!notificationQueue) {
    notificationQueue = new Queue<NotificationJobData>(QUEUE_NAMES.NOTIFICATION, {
      connection: createBullMQConnection(),
      defaultJobOptions,
    });
  }
  return notificationQueue;
};

export const getEmailQueue = (): Queue<EmailJobData> => {
  if (!emailQueue) {
    emailQueue = new Queue<EmailJobData>(QUEUE_NAMES.EMAIL, {
      connection: createBullMQConnection(),
      defaultJobOptions,
    });
  }
  return emailQueue;
};

export const getCronQueue = (): Queue<CronJobData> => {
  if (!cronQueue) {
    cronQueue = new Queue<CronJobData>(QUEUE_NAMES.CRON, {
      connection: createBullMQConnection(),
      defaultJobOptions: {
        ...defaultJobOptions,
        removeOnComplete: 50,
      },
    });
  }
  return cronQueue;
};

export const closeQueues = async () => {
  await Promise.all([
    notificationQueue?.close(),
    emailQueue?.close(),
    cronQueue?.close(),
  ]);
  notificationQueue = null;
  emailQueue = null;
  cronQueue = null;
};
