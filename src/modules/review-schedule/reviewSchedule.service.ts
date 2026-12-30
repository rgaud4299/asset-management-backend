import fs from "fs";
import path from "path";
import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateReviewScheduleInput,
  ListReviewSchedulesQuery,
  UpdateReviewScheduleInput,
  UpdateReviewStatusInput,
} from "./reviewSchedule.validation";

const REVIEW_UPLOAD_DIR = path.join(process.cwd(), "uploads", "reviews");
const ALLOWED_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const REVIEW_INCLUDE = {
  category: { select: { id: true, name: true, code: true } },
  subcategory: { select: { id: true, name: true, code: true } },
  asset: {
    select: {
      id: true,
      name: true,
      assetCode: true,
      assetTag: true,
      status: true,
      photoUrl: true,
    },
  },
  location: { select: { id: true, name: true, code: true } },
  reviewer: {
    select: { id: true, name: true, designation: true, email: true },
  },
  createdBy: {
    select: { id: true, fullName: true, email: true },
  },
} as const;

const removeLocalFile = (publicPath: string | null) => {
  if (!publicPath || !publicPath.startsWith("/uploads/reviews/")) return;
  const fullPath = path.join(REVIEW_UPLOAD_DIR, path.basename(publicPath));
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
};

export const generateNextReviewCode = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const prefix = `REV-${year}-`;
  const existing = await prisma.assetReviewSchedule.findMany({
    where: { reviewCode: { startsWith: prefix } },
    select: { reviewCode: true },
  });

  let maxSeq = 0;
  for (const r of existing) {
    const suffix = r.reviewCode.slice(prefix.length);
    const num = Number.parseInt(suffix, 10);
    if (!Number.isNaN(num) && num > maxSeq) maxSeq = num;
  }

  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
};

export const getReviewSummary = async () => {
  const [scheduledCount, inProgressCount, completedCount, cancelledCount] =
    await Promise.all([
      prisma.assetReviewSchedule.count({ where: { status: "SCHEDULED" } }),
      prisma.assetReviewSchedule.count({ where: { status: "IN_PROGRESS" } }),
      prisma.assetReviewSchedule.count({ where: { status: "COMPLETED" } }),
      prisma.assetReviewSchedule.count({ where: { status: "CANCELLED" } }),
    ]);

  return {
    total: scheduledCount + inProgressCount + completedCount + cancelledCount,
    scheduledCount,
    inProgressCount,
    completedCount,
    cancelledCount,
  };
};

export const createReviewSchedule = async (
  body: CreateReviewScheduleInput,
  currentUser?: { id?: string; fullName?: string }
) => {
  const reviewCode = body.reviewCode || (await generateNextReviewCode());

  const dup = await prisma.assetReviewSchedule.findUnique({
    where: { reviewCode },
  });
  if (dup) {
    throw new AppError(statusCode.conflict, "Review ID already exists");
  }

  const [category, asset, location] = await Promise.all([
    prisma.category.findUnique({ where: { id: body.categoryId } }),
    prisma.asset.findUnique({ where: { id: body.assetId } }),
    prisma.location.findUnique({ where: { id: body.locationId } }),
  ]);

  if (!category) throw new AppError(statusCode.notFound, "Category not found");
  if (!asset) throw new AppError(statusCode.notFound, "Asset not found");
  if (!location) throw new AppError(statusCode.notFound, "Location not found");

  if (body.subcategoryId) {
    const sub = await prisma.subcategory.findUnique({
      where: { id: body.subcategoryId },
    });
    if (!sub) throw new AppError(statusCode.notFound, "Subcategory not found");
    if (sub.categoryId !== body.categoryId) {
      throw new AppError(
        statusCode.badRequest,
        "Subcategory does not belong to the selected category"
      );
    }
  }

  let auditorName = body.auditorName;
  if (body.reviewerId) {
    const emp = await prisma.employee.findUnique({
      where: { id: body.reviewerId },
    });
    if (!emp) throw new AppError(statusCode.notFound, "Reviewer employee not found");
    if (!auditorName) auditorName = emp.name;
  }

  const created = await prisma.assetReviewSchedule.create({
    data: {
      reviewCode,
      title: body.title,
      reviewType: body.reviewType,
      status: body.status,
      categoryId: body.categoryId,
      subcategoryId: body.subcategoryId,
      assetId: body.assetId,
      locationId: body.locationId,
      building: body.building,
      floor: body.floor,
      room: body.room,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      createdDate: body.createdDate ? new Date(body.createdDate) : new Date(),
      createdById: currentUser?.id,
      createdByName: body.createdByName || currentUser?.fullName || "Admin",
      reviewerId: body.reviewerId,
      auditorName,
      instructions: body.instructions,
      startedAt: body.status === "IN_PROGRESS" ? new Date() : null,
      completedAt: body.status === "COMPLETED" ? new Date() : null,
    },
    include: REVIEW_INCLUDE,
  });

  return created;
};

export const listReviewSchedules = async (query: ListReviewSchedulesQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.reviewType) where.reviewType = query.reviewType;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.subcategoryId) where.subcategoryId = query.subcategoryId;
  if (query.locationId) where.locationId = query.locationId;
  if (query.assetId) where.assetId = query.assetId;

  if (query.search) {
    where.OR = [
      { reviewCode: { contains: query.search, mode: "insensitive" } },
      { title: { contains: query.search, mode: "insensitive" } },
      { auditorName: { contains: query.search, mode: "insensitive" } },
      { asset: { name: { contains: query.search, mode: "insensitive" } } },
      { asset: { assetTag: { contains: query.search, mode: "insensitive" } } },
      { location: { name: { contains: query.search, mode: "insensitive" } } },
    ];
  }

  const [schedules, totalItems, summary] = await Promise.all([
    prisma.assetReviewSchedule.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
      include: REVIEW_INCLUDE,
    }),
    prisma.assetReviewSchedule.count({ where }),
    getReviewSummary(),
  ]);

  return {
    schedules,
    summary,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    },
  };
};

export const getReviewScheduleById = async (id: string) => {
  const rec = await prisma.assetReviewSchedule.findUnique({
    where: { id },
    include: REVIEW_INCLUDE,
  });
  if (!rec) {
    throw new AppError(statusCode.notFound, "Review schedule not found");
  }
  return rec;
};

export const updateReviewSchedule = async (
  id: string,
  body: UpdateReviewScheduleInput
) => {
  const existing = await prisma.assetReviewSchedule.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Review schedule not found");
  }

  if (body.reviewCode && body.reviewCode !== existing.reviewCode) {
    const dup = await prisma.assetReviewSchedule.findUnique({
      where: { reviewCode: body.reviewCode },
    });
    if (dup) {
      throw new AppError(statusCode.conflict, "Review ID already exists");
    }
  }

  const nextCategoryId = body.categoryId ?? existing.categoryId;
  const nextSubcategoryId =
    body.subcategoryId !== undefined
      ? body.subcategoryId
      : existing.subcategoryId;

  if (body.categoryId && body.categoryId !== existing.categoryId) {
    const cat = await prisma.category.findUnique({
      where: { id: body.categoryId },
    });
    if (!cat) throw new AppError(statusCode.notFound, "Category not found");
  }

  if (nextSubcategoryId) {
    const sub = await prisma.subcategory.findUnique({
      where: { id: nextSubcategoryId },
    });
    if (!sub) throw new AppError(statusCode.notFound, "Subcategory not found");
    if (sub.categoryId !== nextCategoryId) {
      throw new AppError(
        statusCode.badRequest,
        "Subcategory does not belong to the selected category"
      );
    }
  }

  if (body.assetId && body.assetId !== existing.assetId) {
    const asset = await prisma.asset.findUnique({ where: { id: body.assetId } });
    if (!asset) throw new AppError(statusCode.notFound, "Asset not found");
  }

  if (body.locationId && body.locationId !== existing.locationId) {
    const location = await prisma.location.findUnique({
      where: { id: body.locationId },
    });
    if (!location) throw new AppError(statusCode.notFound, "Location not found");
  }

  if (body.reviewerId && body.reviewerId !== existing.reviewerId) {
    const emp = await prisma.employee.findUnique({
      where: { id: body.reviewerId },
    });
    if (!emp) throw new AppError(statusCode.notFound, "Reviewer employee not found");
  }

  const nextStart = body.startDate ? new Date(body.startDate) : existing.startDate;
  const nextEnd = body.endDate ? new Date(body.endDate) : existing.endDate;
  if (nextEnd < nextStart) {
    throw new AppError(
      statusCode.badRequest,
      "Review end date cannot be before start date"
    );
  }

  const data: any = {
    ...body,
    startDate: nextStart,
    endDate: nextEnd,
    createdDate: body.createdDate ? new Date(body.createdDate) : undefined,
  };

  if (body.status === "IN_PROGRESS" && !existing.startedAt) {
    data.startedAt = new Date();
  }
  if (body.status === "COMPLETED" && !existing.completedAt) {
    data.completedAt = new Date();
  }

  const updated = await prisma.assetReviewSchedule.update({
    where: { id },
    data,
    include: REVIEW_INCLUDE,
  });

  return updated;
};

export const updateReviewStatus = async (
  id: string,
  body: UpdateReviewStatusInput
) => {
  const existing = await prisma.assetReviewSchedule.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Review schedule not found");
  }

  if (existing.status === "COMPLETED" && body.status === "COMPLETED") {
    throw new AppError(
      statusCode.badRequest,
      "Review schedule is already marked as completed"
    );
  }
  if (existing.status === "CANCELLED" && body.status === "IN_PROGRESS") {
    throw new AppError(
      statusCode.badRequest,
      "Cancelled review schedule cannot be started"
    );
  }

  const data: any = { status: body.status };
  if (body.auditOutcome !== undefined) data.auditOutcome = body.auditOutcome;
  if (body.findings !== undefined) data.findings = body.findings;
  if (body.auditorName !== undefined) data.auditorName = body.auditorName;
  if (body.status === "IN_PROGRESS" && !existing.startedAt) {
    data.startedAt = new Date();
  }
  if (body.status === "COMPLETED") {
    data.completedAt = new Date();
  }

  const updated = await prisma.assetReviewSchedule.update({
    where: { id },
    data,
    include: REVIEW_INCLUDE,
  });

  return updated;
};

export const uploadReviewAttachment = async (
  id: string,
  file?: Express.Multer.File
) => {
  if (!file) {
    throw new AppError(statusCode.badRequest, "Attachment file is required");
  }
  if (!ALLOWED_MIMES.includes(file.mimetype)) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(
      statusCode.badRequest,
      "Only PDF, Word, or image files are allowed"
    );
  }

  const existing = await prisma.assetReviewSchedule.findUnique({ where: { id } });
  if (!existing) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.notFound, "Review schedule not found");
  }

  fs.mkdirSync(REVIEW_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || file.filename) || ".pdf";
  const filename = `review-${id}-${Date.now()}${ext}`;
  fs.copyFileSync(file.path, path.join(REVIEW_UPLOAD_DIR, filename));
  if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  removeLocalFile(existing.attachmentUrl);

  const updated = await prisma.assetReviewSchedule.update({
    where: { id },
    data: { attachmentUrl: `/uploads/reviews/${filename}` },
    include: REVIEW_INCLUDE,
  });

  return updated;
};

export const removeReviewAttachment = async (id: string) => {
  const existing = await prisma.assetReviewSchedule.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Review schedule not found");
  }
  removeLocalFile(existing.attachmentUrl);

  const updated = await prisma.assetReviewSchedule.update({
    where: { id },
    data: { attachmentUrl: null },
    include: REVIEW_INCLUDE,
  });
  return updated;
};

export const deleteReviewSchedule = async (id: string) => {
  const existing = await prisma.assetReviewSchedule.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Review schedule not found");
  }

  removeLocalFile(existing.attachmentUrl);
  await prisma.assetReviewSchedule.delete({ where: { id } });
  return { deleted: true };
};
