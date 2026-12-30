import { Request, Response } from "express";
import * as AuthService from "./auth.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const loginWithEmail = catchAsync(async (req: Request, res: Response) => {
  const data = await AuthService.loginWithEmail(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Login successful",
    null,
    res
  );
});

export const sendSignupEmailOtp = catchAsync(async (req: Request, res: Response) => {
  const data = await AuthService.sendEmailOtp(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.create,
    "Verification OTP sent successfully",
    null,
    res
  );
});

export const verifySignupEmailOtp = catchAsync(async (req: Request, res: Response) => {
  const data = await AuthService.verifyEmailOtp(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Email OTP verified",
    null,
    res
  );
});

export const sendForgotPasswordOtp = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AuthService.sendForgotPasswordOtp(req.body);
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Password reset OTP sent successfully",
      null,
      res
    );
  }
);

export const verifyForgotPasswordOtp = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AuthService.verifyForgotPasswordOtp(req.body);
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "OTP verified successfully",
      null,
      res
    );
  }
);

export const resetPassword = catchAsync(async (req: Request, res: Response) => {
  const data = await AuthService.resetPassword(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Password reset successfully",
    null,
    res
  );
});

export const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const token = req.body?.refreshToken || req.cookies?.refreshToken;
  const data = await AuthService.refreshToken(token);
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Token refreshed successfully",
    null,
    res
  );
});

export const logout = catchAsync(async (req: Request, res: Response) => {
  const data = await AuthService.logoutUser(req.userId!);
  res.clearCookie("refreshToken");
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Logged out successfully",
    null,
    res
  );
});

export const changePassword = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthService.changePassword(req.userId!, req.body);
  return apiResponseSuccess(
    result,
    true,
    statusCode.success,
    "Password changed successfully",
    null,
    res
  );
});
