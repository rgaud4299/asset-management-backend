import { Router } from "express";
import * as NotificationController from "./notification.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import {
  registerDeviceTokenSchema,
  sendTestNotificationSchema,
} from "./notification.validation";

const router = Router();

router.use(authorize());

router.get("/", NotificationController.listMyNotifications);
router.post(
  "/device-token",
  validate(registerDeviceTokenSchema),
  NotificationController.registerDeviceToken
);
router.delete(
  "/device-token/:token",
  NotificationController.unregisterDeviceToken
);
router.patch("/:id/read", NotificationController.markAsRead);
router.post(
  "/send",
  authorize({ roles: ["ADMIN"] }),
  validate(sendTestNotificationSchema),
  NotificationController.enqueueNotification
);

export default router;
