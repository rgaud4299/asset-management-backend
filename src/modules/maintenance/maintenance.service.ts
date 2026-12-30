import fs from "fs";
import path from "path";
import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateMaintenanceInput,
  ListMaintenancesQuery,
  UpdateMaintenanceInput,
  UpdateMaintenanceStatusInput,
} from "./maintenance.validation";

const MAINTENANCE_UPLOAD_DIR = path.join(
  process.cwd(),
  "uploads",
  "maintenance"
);
const ALLOWED_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
];

const MAINTENANCE_INCLUDE = {
  asset: {
    select: {
      id: true,
      name: true,
      assetCode: true,
      assetTag: true,
      status: true,
      location: { select: { id: true, name: true, code: true } },
    },
  },
  vendor: {
    select: { id: true, name: true, code: true, phone: true },
  },
} as const;

const removeLocalFile = (publicPath: string | null) => {
  if (!publicPath || !publicPath.startsWith("/uploads/maintenance/")) return;
  const fullPath = path.join(MAINTENANCE_UPLOAD_DIR, path.basename(publicPath));
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
};

const computeNextDate = (
  date: Date,
  repeat: string
): Date | null => {
  const next = new Date(date);
  switch (repeat) {
    case "WEEKLY":
      next.setDate(next.getDate() + 7);
      return next;
    case "MONTHLY":
      next.setMonth(next.getMonth() + 1);
      return next;
    case "QUARTERLY":
      next.setMonth(next.getMonth() + 3);
      return next;
    case "HALF_YEARLY":
      next.setMonth(next.getMonth() + 6);
      return next;
    case "YEARLY":
      next.setFullYear(next.getFullYear() + 1);
      return next;
    default:
      return null;
  }
};

const formatMaintenance = (m: any) => ({
  ...m,
  cost: m.cost !== null && m.cost !== undefined ? Number(m.cost) : null,
});

const restoreAssetStatusIfIdle = async (tx: any, assetId: string) => {
  const ongoing = await tx.maintenance.count({
    where: { assetId, status: "IN_PROGRESS" },
  });
  if (ongoing > 0) return;

  const asset = await tx.asset.findUnique({
    where: { id: assetId },
    include: {
      assignments: { where: { status: "ISSUED" }, select: { quantity: true } },
    },
  });
  if (!asset || asset.status !== "UNDER_MAINTENANCE") return;

  const issuedCount = asset.assignments.reduce(
    (s: number, a: any) => s + a.quantity,
    0
  );
  await tx.asset.update({
    where: { id: assetId },
    data: {
      status: issuedCount >= asset.quantity ? "ASSIGNED" : "AVAILABLE",
    },
  });
};

export const getMaintenanceSummary = async () => {
  const [scheduledCount, inProgressCount, completedCount, cancelledCount, costAgg] =
    await Promise.all([
      prisma.maintenance.count({ where: { status: "SCHEDULED" } }),
      prisma.maintenance.count({ where: { status: "IN_PROGRESS" } }),
      prisma.maintenance.count({ where: { status: "COMPLETED" } }),
      prisma.maintenance.count({ where: { status: "CANCELLED" } }),
      prisma.maintenance.aggregate({ _sum: { cost: true } }),
    ]);

  return {
    scheduledCount,
    inProgressCount,
    completedCount,
    cancelledCount,
    totalCost: Number(costAgg._sum.cost || 0),
  };
};

export const createMaintenance = async (body: CreateMaintenanceInput) => {
  const asset = await prisma.asset.findUnique({ where: { id: body.assetId } });
  if (!asset) throw new AppError(statusCode.notFound, "Asset not found");

  let technicianVendor = body.technicianVendor;
  if (body.vendorId) {
    const vendor = await prisma.vendor.findUnique({
      where: { id: body.vendorId },
    });
    if (!vendor) throw new AppError(statusCode.notFound, "Vendor not found");
    if (!technicianVendor) technicianVendor = vendor.name;
  }

  const created = await prisma.$transaction(async (tx) => {
    const rec = await tx.maintenance.create({
      data: {
        assetId: body.assetId,
        type: body.type,
        priority: body.priority,
        title: body.title,
        description: body.description,
        scheduledDate: new Date(body.scheduledDate),
        repeatSchedule: body.repeatSchedule,
        reminderBefore: body.reminderBefore,
        technicianVendor,
        vendorId: body.vendorId,
        cost: body.cost,
        notes: body.notes,
        status: body.status,
        startedAt: body.status === "IN_PROGRESS" ? new Date() : null,
        completedAt: body.status === "COMPLETED" ? new Date() : null,
      },
      include: MAINTENANCE_INCLUDE,
    });

    if (body.status === "IN_PROGRESS") {
      await tx.asset.update({
        where: { id: body.assetId },
        data: { status: "UNDER_MAINTENANCE" },
      });
    }

    return rec;
  });

  return formatMaintenance(created);
};

export const listMaintenances = async (query: ListMaintenancesQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.status) {
    where.status = query.status;
  } else if (query.tab === "active") {
    where.status = { in: ["SCHEDULED", "IN_PROGRESS"] };
  } else if (query.tab === "history") {
    where.status = { in: ["COMPLETED", "CANCELLED"] };
  }

  if (query.type) where.type = query.type;
  if (query.priority) where.priority = query.priority;
  if (query.assetId) where.assetId = query.assetId;
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: "insensitive" } },
      { technicianVendor: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
      { asset: { name: { contains: query.search, mode: "insensitive" } } },
      { asset: { assetTag: { contains: query.search, mode: "insensitive" } } },
    ];
  }

  const [records, totalItems, summary] = await Promise.all([
    prisma.maintenance.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ scheduledDate: "asc" }, { createdAt: "desc" }],
      include: MAINTENANCE_INCLUDE,
    }),
    prisma.maintenance.count({ where }),
    getMaintenanceSummary(),
  ]);

  return {
    maintenances: records.map(formatMaintenance),
    summary,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    },
  };
};

export const getMaintenanceById = async (id: string) => {
  const rec = await prisma.maintenance.findUnique({
    where: { id },
    include: MAINTENANCE_INCLUDE,
  });
  if (!rec) {
    throw new AppError(statusCode.notFound, "Maintenance record not found");
  }
  return formatMaintenance(rec);
};

export const updateMaintenance = async (
  id: string,
  body: UpdateMaintenanceInput
) => {
  const existing = await prisma.maintenance.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Maintenance record not found");
  }

  if (body.assetId && body.assetId !== existing.assetId) {
    const asset = await prisma.asset.findUnique({ where: { id: body.assetId } });
    if (!asset) throw new AppError(statusCode.notFound, "Asset not found");
  }

  if (body.vendorId && body.vendorId !== existing.vendorId) {
    const vendor = await prisma.vendor.findUnique({
      where: { id: body.vendorId },
    });
    if (!vendor) throw new AppError(statusCode.notFound, "Vendor not found");
  }

  const data: any = { ...body };
  if (body.scheduledDate) data.scheduledDate = new Date(body.scheduledDate);

  const nextStatus = body.status ?? existing.status;
  if (nextStatus === "IN_PROGRESS" && !existing.startedAt) {
    data.startedAt = new Date();
  }
  if (nextStatus === "COMPLETED" && !existing.completedAt) {
    data.completedAt = new Date();
  }

  const updated = await prisma.$transaction(async (tx) => {
    const rec = await tx.maintenance.update({
      where: { id },
      data,
      include: MAINTENANCE_INCLUDE,
    });

    if (nextStatus === "IN_PROGRESS") {
      await tx.asset.update({
        where: { id: rec.assetId },
        data: { status: "UNDER_MAINTENANCE" },
      });
    } else if (
      existing.status === "IN_PROGRESS" &&
      (nextStatus === "COMPLETED" || nextStatus === "CANCELLED" || nextStatus === "SCHEDULED")
    ) {
      await restoreAssetStatusIfIdle(tx, existing.assetId);
    }

    return rec;
  });

  return formatMaintenance(updated);
};

export const updateMaintenanceStatus = async (
  id: string,
  body: UpdateMaintenanceStatusInput
) => {
  const existing = await prisma.maintenance.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Maintenance record not found");
  }

  if (existing.status === "COMPLETED" && body.status === "COMPLETED") {
    throw new AppError(
      statusCode.badRequest,
      "Maintenance is already marked as completed"
    );
  }
  if (existing.status === "CANCELLED" && body.status === "IN_PROGRESS") {
    throw new AppError(
      statusCode.badRequest,
      "Cancelled maintenance cannot be started"
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const updateData: any = { status: body.status };
    if (body.cost !== undefined) updateData.cost = body.cost;
    if (body.notes !== undefined) updateData.notes = body.notes;
    if (body.status === "IN_PROGRESS" && !existing.startedAt) {
      updateData.startedAt = new Date();
    }
    if (body.status === "COMPLETED") {
      updateData.completedAt = new Date();
    }

    const updated = await tx.maintenance.update({
      where: { id },
      data: updateData,
      include: MAINTENANCE_INCLUDE,
    });

    let nextScheduled: any = null;
    if (body.status === "IN_PROGRESS") {
      await tx.asset.update({
        where: { id: existing.assetId },
        data: { status: "UNDER_MAINTENANCE" },
      });
    } else if (body.status === "COMPLETED" || body.status === "CANCELLED") {
      await restoreAssetStatusIfIdle(tx, existing.assetId);

      // Auto-create next recurring schedule on completion
      if (body.status === "COMPLETED" && existing.repeatSchedule !== "NEVER") {
        const nextDate = computeNextDate(
          existing.scheduledDate,
          existing.repeatSchedule
        );
        if (nextDate) {
          nextScheduled = await tx.maintenance.create({
            data: {
              assetId: existing.assetId,
              type: existing.type,
              priority: existing.priority,
              title: existing.title,
              description: existing.description,
              scheduledDate: nextDate,
              repeatSchedule: existing.repeatSchedule,
              reminderBefore: existing.reminderBefore,
              technicianVendor: existing.technicianVendor,
              vendorId: existing.vendorId,
              status: "SCHEDULED",
            },
            include: MAINTENANCE_INCLUDE,
          });
        }
      }
    }

    return {
      maintenance: formatMaintenance(updated),
      nextScheduled: nextScheduled ? formatMaintenance(nextScheduled) : null,
    };
  });

  return result;
};

const handleUpload = async (
  id: string,
  field: "referenceUrl" | "invoiceUrl",
  file?: Express.Multer.File
) => {
  if (!file) {
    throw new AppError(statusCode.badRequest, "File is required");
  }
  if (!ALLOWED_MIMES.includes(file.mimetype)) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(
      statusCode.badRequest,
      "Only PDF or image files are allowed"
    );
  }

  const existing = await prisma.maintenance.findUnique({ where: { id } });
  if (!existing) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.notFound, "Maintenance record not found");
  }

  fs.mkdirSync(MAINTENANCE_UPLOAD_DIR, { recursive: true });
  const prefix = field === "referenceUrl" ? "ref" : "inv";
  const ext = path.extname(file.originalname || file.filename) || ".jpg";
  const filename = `${prefix}-${id}-${Date.now()}${ext}`;
  fs.copyFileSync(file.path, path.join(MAINTENANCE_UPLOAD_DIR, filename));
  if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  removeLocalFile(existing[field]);

  const updated = await prisma.maintenance.update({
    where: { id },
    data: { [field]: `/uploads/maintenance/${filename}` },
    include: MAINTENANCE_INCLUDE,
  });

  return formatMaintenance(updated);
};

export const uploadReference = (id: string, file?: Express.Multer.File) =>
  handleUpload(id, "referenceUrl", file);

export const uploadInvoice = (id: string, file?: Express.Multer.File) =>
  handleUpload(id, "invoiceUrl", file);

export const deleteMaintenance = async (id: string) => {
  const existing = await prisma.maintenance.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Maintenance record not found");
  }

  removeLocalFile(existing.referenceUrl);
  removeLocalFile(existing.invoiceUrl);

  await prisma.$transaction(async (tx) => {
    await tx.maintenance.delete({ where: { id } });
    if (existing.status === "IN_PROGRESS") {
      await restoreAssetStatusIfIdle(tx, existing.assetId);
    }
  });

  return { deleted: true };
};
