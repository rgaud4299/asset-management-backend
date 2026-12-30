import prisma from "../../config/prisma";
import { getNotificationQueue } from "../../jobs/queues";
import {
  RegisterDeviceTokenInput,
  SendTestNotificationInput,
} from "./notification.validation";

export const registerDeviceToken = async (
  userId: string,
  body: RegisterDeviceTokenInput
) => {
  return prisma.deviceToken.upsert({
    where: { token: body.token },
    update: { userId, platform: body.platform, isActive: true },
    create: {
      userId,
      token: body.token,
      platform: body.platform,
      isActive: true,
    },
  });
};

export const unregisterDeviceToken = async (userId: string, token: string) => {
  await prisma.deviceToken.updateMany({
    where: { userId, token },
    data: { isActive: false },
  });
  return { success: true };
};

export const listMyNotifications = async (userId: string) => {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
};

export const markAsRead = async (userId: string, notificationId: string) => {
  await prisma.notification.updateMany({
    where: { id: notificationId, userId },
    data: { isRead: true },
  });
  return { success: true };
};

export const enqueueNotification = async (body: SendTestNotificationInput) => {
  const queue = getNotificationQueue();
  const job = await queue.add("send-push", {
    userId: body.userId,
    title: body.title,
    body: body.body,
    type: body.type || "INFO",
    data: body.data,
    saveToDb: true,
  });
  return { jobId: job.id, queued: true };
};
