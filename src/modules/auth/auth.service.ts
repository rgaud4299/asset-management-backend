import crypto from "crypto";
import jwt from "jsonwebtoken";
import prisma from "../../config/prisma";
import { hashPassword, comparePassword } from "../../utils/hash";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
} from "../../utils/jwt";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import { getEmailQueue } from "../../jobs/queues";
import {
  LoginInput,
  SignupInput,
  VerifyEmailOtpInput,
  ForgotPasswordInput,
  VerifyForgotPasswordOtpInput,
  ResetPasswordInput,
  ChangePasswordInput,
} from "./auth.validation";

export const loginWithEmail = async (body: LoginInput) => {
  const { email, password } = body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (user?.lockoutUntil && user.lockoutUntil > new Date()) {
    const remainingTime = Math.ceil(
      (user.lockoutUntil.getTime() - Date.now()) / (60 * 1000)
    );
    throw new AppError(
      statusCode.forbidden,
      `Account is temporarily locked. Try again in ${remainingTime} minutes.`
    );
  }

  const isMatch = user ? await comparePassword(password, user.password) : false;

  if (!user || !isMatch) {
    if (user) {
      const newAttempts = user.failedLoginAttempts + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: newAttempts,
          ...(newAttempts >= 5
            ? { lockoutUntil: new Date(Date.now() + 15 * 60 * 1000) }
            : {}),
        },
      });
    }
    throw new AppError(statusCode.unauthorize, "Invalid email or password");
  }

  if (!user.isActive) {
    throw new AppError(statusCode.forbidden, "Account is disabled");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockoutUntil: null },
  });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "LOGIN",
      entity: "User",
      entityId: user.id,
      details: { email: user.email, role: user.role },
    },
  });

  const accessToken = generateAccessToken(user.id, user.role, user.tokenVersion);
  const refreshToken = generateRefreshToken(
    user.id,
    user.role,
    user.tokenVersion
  );

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      designation: user.designation,
      organization: user.organization,
      profilePhoto: user.profilePhoto,
    },
  };
};

export const sendEmailOtp = async (body: SignupInput) => {
  const { email, fullName, password, phoneNumber, designation, organization } = body;

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser && existingUser.isEmailVerified) {
    throw new AppError(statusCode.conflict, "Account already exists");
  }

  const hashedPassword = await hashPassword(password);
  const otp =
    process.env.NODE_ENV === "production"
      ? crypto.randomInt(100000, 999999).toString()
      : "123456";
  const hashedOtp = await hashPassword(otp);
  const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      fullName,
      password: hashedPassword,
      phoneNumber,
      designation,
      organization,
      emailOtp: hashedOtp,
      otpExpiry,
      lastOtpSentAt: new Date(),
    },
    create: {
      email,
      fullName,
      password: hashedPassword,
      phoneNumber,
      designation,
      organization,
      emailOtp: hashedOtp,
      otpExpiry,
      role: "ADMIN",
      lastOtpSentAt: new Date(),
    },
  });

  // Queue OTP email via BullMQ (non-blocking)
  if (process.env.ENABLE_BULLMQ !== "false") {
    await getEmailQueue()
      .add("send-otp", { type: "OTP", to: email, otp })
      .catch((err) => console.error("[Auth] Failed to enqueue OTP email:", err.message));
  }

  return {
    pendingUserId: user.id,
    ...(process.env.NODE_ENV !== "production" ? { otp } : {}),
  };
};

export const verifyEmailOtp = async (body: VerifyEmailOtpInput) => {
  const { pendingUserId, otp } = body;
  const user = await prisma.user.findUnique({ where: { id: pendingUserId } });

  if (!user) {
    throw new AppError(statusCode.notFound, "User not found");
  }
  const isOtpValid = user.emailOtp
    ? await comparePassword(otp, user.emailOtp)
    : false;
  if (!isOtpValid) {
    throw new AppError(statusCode.badRequest, "Incorrect verification code");
  }
  if (user.otpExpiry && user.otpExpiry < new Date()) {
    throw new AppError(
      statusCode.badRequest,
      "OTP has expired. Please request a new one."
    );
  }

  const updatedUser = await prisma.user.update({
    where: { id: pendingUserId },
    data: {
      isEmailVerified: true,
      emailOtp: null,
      otpExpiry: null,
    },
  });

  const accessToken = generateAccessToken(
    updatedUser.id,
    updatedUser.role,
    updatedUser.tokenVersion
  );
  const refreshToken = generateRefreshToken(
    updatedUser.id,
    updatedUser.role,
    updatedUser.tokenVersion
  );

  return {
    accessToken,
    refreshToken,
    user: {
      id: updatedUser.id,
      email: updatedUser.email,
      fullName: updatedUser.fullName,
      role: updatedUser.role,
      designation: updatedUser.designation,
      organization: updatedUser.organization,
      profilePhoto: updatedUser.profilePhoto,
    },
  };
};

export const sendForgotPasswordOtp = async (body: ForgotPasswordInput) => {
  const { email } = body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return { message: "User not found" };
  }

  const otp =
    process.env.NODE_ENV === "production"
      ? crypto.randomInt(100000, 999999).toString()
      : "123456";
  const hashedOtp = await hashPassword(otp);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailOtp: hashedOtp,
      otpExpiry: new Date(Date.now() + 10 * 60 * 1000),
      lastOtpSentAt: new Date(),
    },
  });

  // Send OTP email only (no reset link or token sent via email)
  if (process.env.ENABLE_BULLMQ !== "false") {
    await getEmailQueue()
      .add("send-forgot-password-otp", { type: "OTP", to: email, otp })
      .catch((err) =>
        console.error(
          "[Auth] Failed to enqueue forgot-password OTP email:",
          err.message
        )
      );
  }

  return {
    message: "If the email exists, an OTP has been sent.",
    ...(process.env.NODE_ENV !== "production" ? { otp } : {}),
  };
};

export const verifyForgotPasswordOtp = async (
  body: VerifyForgotPasswordOtpInput
) => {
  const { email, otp } = body;
  const user = await prisma.user.findUnique({ where: { email } });

  const isOtpValid =
    user && user.emailOtp ? await comparePassword(otp, user.emailOtp) : false;
  if (!user || !isOtpValid) {
    throw new AppError(statusCode.badRequest, "Invalid OTP");
  }

  if (user.otpExpiry && user.otpExpiry < new Date()) {
    throw new AppError(
      statusCode.badRequest,
      "OTP has expired. Please request a new one."
    );
  }

  // Clear OTP so it cannot be reused
  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailOtp: null,
      otpExpiry: null,
    },
  });

  // Issue a short-lived resetToken strictly for the reset-password step
  const resetToken = jwt.sign(
    { userId: user.id, purpose: "PASSWORD_RESET" },
    process.env.ACCESS_TOKEN_SECRET!,
    { expiresIn: "10m" }
  );

  return {
    resetToken,
  };
};

export const resetPassword = async (body: ResetPasswordInput) => {
  const { resetToken, password } = body;
  try {
    const decoded = jwt.verify(resetToken, process.env.ACCESS_TOKEN_SECRET!) as {
      userId: string;
      purpose?: string;
    };

    if (decoded.purpose !== "PASSWORD_RESET") {
      throw new AppError(statusCode.badRequest, "Invalid password reset token");
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) {
      throw new AppError(statusCode.notFound, "User not found");
    }

    const hashedPassword = await hashPassword(password);
    await prisma.user.update({
      where: { id: decoded.userId },
      data: {
        password: hashedPassword,
        emailOtp: null,
        otpExpiry: null,
        tokenVersion: user.tokenVersion + 1,
      },
    });

    return { message: "Password updated — other sessions were signed out" };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      statusCode.badRequest,
      "Invalid or expired password reset token"
    );
  }
};

export const refreshToken = async (token?: string) => {
  if (!token) {
    throw new AppError(statusCode.unauthorize, "Refresh token is required");
  }

  try {
    const decoded = verifyToken(token, "refresh");
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!user || !user.isActive) {
      throw new AppError(
        statusCode.unauthorize,
        "User no longer exists or is disabled"
      );
    }

    if (
      decoded.tokenVersion !== undefined &&
      decoded.tokenVersion !== user.tokenVersion
    ) {
      throw new AppError(statusCode.unauthorize, "Refresh token revoked");
    }

    const accessToken = generateAccessToken(
      user.id,
      user.role,
      user.tokenVersion
    );
    const newRefreshToken = generateRefreshToken(
      user.id,
      user.role,
      user.tokenVersion
    );

    return { accessToken, refreshToken: newRefreshToken };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(statusCode.unauthorize, "Invalid refresh token");
  }
};

export const logoutUser = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user) {
    await prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: user.tokenVersion + 1 },
    });
  }
  return { success: true };
};

export const changePassword = async (
  userId: string,
  body: ChangePasswordInput
) => {
  const { currentPassword, newPassword } = body;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(statusCode.notFound, "User not found");
  }

  const isMatch = await comparePassword(currentPassword, user.password);
  if (!isMatch) {
    throw new AppError(statusCode.badRequest, "Incorrect current password");
  }

  const hashedPassword = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
      tokenVersion: user.tokenVersion + 1,
    },
  });

  return { message: "Password updated — other sessions were signed out" };
};
