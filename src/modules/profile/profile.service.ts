import fs from "fs";
import path from "path";
import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { comparePassword } from "../../utils/hash";
import { statusCode } from "../../utils/constants";
import { DeleteAccountInput, UpdateProfileInput } from "./profile.validation";

const PROFILE_UPLOAD_DIR = path.join(process.cwd(), "uploads", "profile");

const PROFILE_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phoneNumber: true,
  profilePhoto: true,
  designation: true,
  organization: true,
  role: true,
  isActive: true,
  isEmailVerified: true,
  createdAt: true,
  updatedAt: true,
} as const;

const removeLocalPhoto = (photoPath: string | null) => {
  if (!photoPath || !photoPath.startsWith("/uploads/profile/")) return;
  const filename = path.basename(photoPath);
  const fullPath = path.join(PROFILE_UPLOAD_DIR, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
};

export const getProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PROFILE_SELECT,
  });

  if (!user) {
    throw new AppError(statusCode.notFound, "User not found");
  }

  return user;
};

export const updateProfile = async (
  userId: string,
  body: UpdateProfileInput
) => {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "User not found");
  }

  return prisma.user.update({
    where: { id: userId },
    data: body,
    select: PROFILE_SELECT,
  });
};

export const updateProfilePhoto = async (
  userId: string,
  file?: Express.Multer.File
) => {
  if (!file) {
    throw new AppError(statusCode.badRequest, "Profile photo is required");
  }

  if (!file.mimetype.startsWith("image/")) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.badRequest, "Only image files are allowed");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.notFound, "User not found");
  }

  fs.mkdirSync(PROFILE_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || file.filename) || ".jpg";
  const safeFilename = `${userId}-${Date.now()}${ext}`;
  const targetPath = path.join(PROFILE_UPLOAD_DIR, safeFilename);

  fs.copyFileSync(file.path, targetPath);
  if (fs.existsSync(file.path)) fs.unlinkSync(file.path);

  removeLocalPhoto(user.profilePhoto);

  const profilePhoto = `/uploads/profile/${safeFilename}`;
  return prisma.user.update({
    where: { id: userId },
    data: { profilePhoto },
    select: PROFILE_SELECT,
  });
};

export const removeProfilePhoto = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(statusCode.notFound, "User not found");
  }

  removeLocalPhoto(user.profilePhoto);

  return prisma.user.update({
    where: { id: userId },
    data: { profilePhoto: null },
    select: PROFILE_SELECT,
  });
};

export const deleteAccount = async (
  userId: string,
  body: DeleteAccountInput
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(statusCode.notFound, "User not found");
  }

  const isMatch = await comparePassword(body.password, user.password);
  if (!isMatch) {
    throw new AppError(statusCode.badRequest, "Incorrect password");
  }

  removeLocalPhoto(user.profilePhoto);

  await prisma.user.delete({ where: { id: userId } });
  return { deleted: true };
};
