import { z } from "zod";

export const registerDeviceTokenSchema = z.object({
  token: z.string().min(10, "Valid FCM device token is required"),
  platform: z.enum(["ANDROID", "IOS", "WEB"]).default("WEB"),
});

export const sendTestNotificationSchema = z.object({
  userId: z.string().uuid("Valid userId is required"),
  title: z.string().min(1, "Title is required"),
  body: z.string().min(1, "Body is required"),
  type: z
    .enum(["INFO", "WARNING", "ALERT", "MAINTENANCE", "ASSIGNMENT"])
    .optional(),
  data: z.record(z.string(), z.string()).optional(),
});

export type RegisterDeviceTokenInput = z.infer<typeof registerDeviceTokenSchema>;
export type SendTestNotificationInput = z.infer<typeof sendTestNotificationSchema>;
