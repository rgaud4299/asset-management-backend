import { Request, Response } from "express";
import * as ProfileService from "./profile.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const getProfile = catchAsync(async (req: Request, res: Response) => {
  const data = await ProfileService.getProfile(req.userId!);
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Profile fetched successfully",
    null,
    res
  );
});

export const updateProfile = catchAsync(async (req: Request, res: Response) => {
  const data = await ProfileService.updateProfile(req.userId!, req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Profile updated successfully",
    null,
    res
  );
});

export const updateProfilePhoto = catchAsync(
  async (req: Request, res: Response) => {
    const data = await ProfileService.updateProfilePhoto(req.userId!, req.file);
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Profile photo updated successfully",
      null,
      res
    );
  }
);

export const removeProfilePhoto = catchAsync(
  async (req: Request, res: Response) => {
    const data = await ProfileService.removeProfilePhoto(req.userId!);
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Profile photo removed successfully",
      null,
      res
    );
  }
);

export const deleteAccount = catchAsync(async (req: Request, res: Response) => {
  const data = await ProfileService.deleteAccount(req.userId!, req.body);
  res.clearCookie("refreshToken");
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Account deleted successfully",
    null,
    res
  );
});
