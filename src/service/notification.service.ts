import prisma from "../config/prisma";
import { getFirebaseMessaging } from "../config/firebase";

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

/**
 * Send a push notification to a single FCM device token.
 */
export const sendPushToToken = async (token: string, payload: PushPayload) => {
  const messaging = getFirebaseMessaging();
  if (!messaging) {
    console.warn("[FCM] Skipped push notification (Firebase not configured)");
    return { skipped: true };
  }

  const response = await messaging.send({
    token,
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: payload.data,
  });

  return { messageId: response };
};

/**
 * Send a push notification to multiple FCM device tokens.
 * Automatically deactivates invalid/unregistered tokens in Postgres.
 */
export const sendPushToTokens = async (
  tokens: string[],
  payload: PushPayload
) => {
  if (!tokens.length) {
    return { successCount: 0, failureCount: 0, skipped: true };
  }

  const messaging = getFirebaseMessaging();
  if (!messaging) {
    console.warn("[FCM] Skipped multicast push (Firebase not configured)");
    return { successCount: 0, failureCount: 0, skipped: true };
  }

  const response = await messaging.sendEachForMulticast({
    tokens,
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: payload.data,
  });

  // Deactivate stale/invalid tokens
  const invalidTokens: string[] = [];
  response.responses.forEach((resp, idx) => {
    if (!resp.success) {
      const code = resp.error?.code;
      if (
        code === "messaging/invalid-registration-token" ||
        code === "messaging/registration-token-not-registered"
      ) {
        invalidTokens.push(tokens[idx]);
      }
    }
  });

  if (invalidTokens.length > 0) {
    await prisma.deviceToken.updateMany({
      where: { token: { in: invalidTokens } },
      data: { isActive: false },
    });
  }

  return {
    successCount: response.successCount,
    failureCount: response.failureCount,
    deactivatedTokens: invalidTokens.length,
  };
};

/**
 * Send a push notification to all active devices of a user.
 */
export const sendPushToUser = async (userId: string, payload: PushPayload) => {
  const devices = await prisma.deviceToken.findMany({
    where: { userId, isActive: true },
    select: { token: true },
  });

  const tokens = devices.map((d) => d.token);
  return sendPushToTokens(tokens, payload);
};

/**
 * Send a push notification to a Firebase topic.
 */
export const sendPushToTopic = async (topic: string, payload: PushPayload) => {
  const messaging = getFirebaseMessaging();
  if (!messaging) {
    console.warn("[FCM] Skipped topic push (Firebase not configured)");
    return { skipped: true };
  }

  const response = await messaging.send({
    topic,
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: payload.data,
  });

  return { messageId: response };
};
