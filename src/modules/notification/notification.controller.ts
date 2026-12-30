import { Request, Response } from "express";
import * as NotificationService from "./notification.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const registerDeviceToken = catchAsync(
  async (req: Request, res: Response) => {
    const data = await NotificationService.registerDeviceToken(
      req.userId!,
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      "Device token registered successfully",
      null,
      res
    );
  }
);

export const unregisterDeviceToken = catchAsync(
  async (req: Request, res: Response) => {
    const data = await NotificationService.unregisterDeviceToken(
      req.userId!,
      String(req.params.token)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Device token unregistered successfully",
      null,
      res
    );
  }
);

export const listMyNotifications = catchAsync(
  async (req: Request, res: Response) => {
    const data = await NotificationService.listMyNotifications(req.userId!);
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Notifications fetched successfully",
      null,
      res
    );
  }
);

export const markAsRead = catchAsync(async (req: Request, res: Response) => {
  const data = await NotificationService.markAsRead(
    req.userId!,
    String(req.params.id)
  );
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Notification marked as read successfully",
    null,
    res
  );
});

export const enqueueNotification = catchAsync(
  async (req: Request, res: Response) => {
    const data = await NotificationService.enqueueNotification(req.body);
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      "Notification queued successfully",
      null,
      res
    );
  }
);
