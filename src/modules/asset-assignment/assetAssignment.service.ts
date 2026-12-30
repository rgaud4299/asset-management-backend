import fs from "fs";
import path from "path";
import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateAssignmentInput,
  ListAssignmentsQuery,
  ReturnAssignmentInput,
} from "./assetAssignment.validation";

const SIGNATURE_UPLOAD_DIR = path.join(process.cwd(), "uploads", "signatures");

const ALLOWED_SIGNATURE_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
];

const ASSIGNMENT_INCLUDE = {
  asset: {
    select: {
      id: true,
      assetCode: true,
      assetTag: true,
      name: true,
      quantity: true,
      status: true,
      photoUrl: true,
      category: { select: { id: true, name: true } },
      subcategory: { select: { id: true, name: true, code: true } },
    },
  },
  employee: {
    select: {
      id: true,
      name: true,
      designation: true,
      phone: true,
      email: true,
    },
  },
  department: { select: { id: true, name: true, code: true } },
  location: { select: { id: true, name: true, code: true } },
  assignedBy: { select: { id: true, fullName: true, email: true } },
} as const;

const removeLocalSignature = (publicPath: string | null) => {
  if (!publicPath || !publicPath.startsWith("/uploads/signatures/")) return;
  const fullPath = path.join(SIGNATURE_UPLOAD_DIR, path.basename(publicPath));
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
};

export const createAssignment = async (
  adminId: string,
  body: CreateAssignmentInput
) => {
  const isBatch = Array.isArray(body.items) && body.items.length > 0;
  const requestedItems = isBatch
    ? body.items!
    : [{ assetId: body.assetId!, quantity: body.quantity ?? 1 }];

  const [employee, admin] = await Promise.all([
    prisma.employee.findUnique({ where: { id: body.employeeId } }),
    prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true, fullName: true },
    }),
  ]);

  if (!employee) throw new AppError(statusCode.notFound, "Employee not found");

  const departmentId = body.departmentId ?? employee.departmentId ?? undefined;
  const locationId = body.locationId ?? employee.locationId ?? undefined;

  if (departmentId) {
    const dept = await prisma.department.findUnique({
      where: { id: departmentId },
    });
    if (!dept) throw new AppError(statusCode.notFound, "Department not found");
  }
  if (locationId) {
    const loc = await prisma.location.findUnique({
      where: { id: locationId },
    });
    if (!loc) throw new AppError(statusCode.notFound, "Location not found");
  }

  const assignedDate = body.assignedDate ? new Date(body.assignedDate) : new Date();
  const dueDate = body.dueDate ? new Date(body.dueDate) : null;
  if (dueDate && dueDate < assignedDate) {
    throw new AppError(
      statusCode.badRequest,
      "Due date cannot be before assigned date"
    );
  }

  // Fetch & validate every requested asset
  const assetIds = requestedItems.map((i) => i.assetId);
  const assets = await prisma.asset.findMany({
    where: { id: { in: assetIds } },
    include: {
      assignments: {
        where: { status: "ISSUED" },
        select: { quantity: true },
      },
    },
  });
  const assetMap = new Map(assets.map((a) => [a.id, a]));

  const plan: Array<{
    assetId: string;
    quantity: number;
    available: number;
  }> = [];

  for (const item of requestedItems) {
    const asset = assetMap.get(item.assetId);
    if (!asset) {
      throw new AppError(
        statusCode.notFound,
        isBatch ? `Asset not found (${item.assetId})` : "Asset not found"
      );
    }

    if (
      ["UNDER_MAINTENANCE", "LOST", "STOLEN", "RETIRED", "DISPOSED", "DAMAGED"].includes(
        asset.status
      )
    ) {
      throw new AppError(
        statusCode.badRequest,
        `${asset.name} cannot be assigned while status is ${asset.status}`
      );
    }

    const assignedSoFar = asset.assignments.reduce(
      (sum, a) => sum + a.quantity,
      0
    );
    const available = asset.quantity - assignedSoFar;
    if (item.quantity > available) {
      throw new AppError(
        statusCode.badRequest,
        isBatch
          ? `Only ${available} unit(s) available for ${asset.name}`
          : `Only ${available} unit(s) available for assignment`
      );
    }

    plan.push({ assetId: item.assetId, quantity: item.quantity, available });
  }

  const assignedByName = body.assignedByName || admin?.fullName || undefined;

  const createdList = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const row of plan) {
      const created = await tx.assetAssignment.create({
        data: {
          assetId: row.assetId,
          employeeId: body.employeeId,
          departmentId,
          locationId,
          assignedById: adminId,
          assignedByName,
          quantity: row.quantity,
          assignedDate,
          dueDate,
          conditionAtAssignment: body.conditionAtAssignment,
          remarks: body.remarks,
          status: "ISSUED",
        },
        include: ASSIGNMENT_INCLUDE,
      });

      if (row.available - row.quantity <= 0) {
        await tx.asset.update({
          where: { id: row.assetId },
          data: { status: "ASSIGNED" },
        });
      }

      results.push(created);
    }
    return results;
  });

  if (isBatch) {
    const totalUnits = plan.reduce((s, r) => s + r.quantity, 0);
    return {
      isBatch: true as const,
      assignments: createdList,
      count: createdList.length,
      totalUnits,
    };
  }

  return { isBatch: false as const, assignment: createdList[0] };
};

export const listAssignments = async (query: ListAssignmentsQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.assetId) where.assetId = query.assetId;
  if (query.employeeId) where.employeeId = query.employeeId;
  if (query.departmentId) where.departmentId = query.departmentId;
  if (query.locationId) where.locationId = query.locationId;
  if (query.search) {
    where.OR = [
      { asset: { name: { contains: query.search, mode: "insensitive" } } },
      { asset: { assetTag: { contains: query.search, mode: "insensitive" } } },
      { asset: { assetCode: { contains: query.search, mode: "insensitive" } } },
      { employee: { name: { contains: query.search, mode: "insensitive" } } },
    ];
  }

  const [assignments, totalItems] = await Promise.all([
    prisma.assetAssignment.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: ASSIGNMENT_INCLUDE,
    }),
    prisma.assetAssignment.count({ where }),
  ]);

  return {
    assignments,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
};

export const getAssignmentById = async (id: string) => {
  const assignment = await prisma.assetAssignment.findUnique({
    where: { id },
    include: ASSIGNMENT_INCLUDE,
  });
  if (!assignment) {
    throw new AppError(statusCode.notFound, "Assignment not found");
  }
  return assignment;
};

export const returnAssignment = async (
  id: string,
  body: ReturnAssignmentInput
) => {
  const existing = await prisma.assetAssignment.findUnique({
    where: { id },
    include: { asset: true },
  });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Assignment not found");
  }
  if (existing.status === "RETURNED") {
    throw new AppError(
      statusCode.badRequest,
      "This asset has already been returned"
    );
  }

  const returnedAt = body.returnedAt ? new Date(body.returnedAt) : new Date();

  return prisma.$transaction(async (tx) => {
    const updated = await tx.assetAssignment.update({
      where: { id },
      data: {
        status: "RETURNED",
        returnedAt,
        returnCondition: body.returnCondition,
        returnNote: body.returnNote,
      },
      include: ASSIGNMENT_INCLUDE,
    });

    const remainingActive = await tx.assetAssignment.aggregate({
      where: { assetId: existing.assetId, status: "ISSUED" },
      _sum: { quantity: true },
    });
    const issuedCount = remainingActive._sum.quantity || 0;

    if (body.returnCondition === "DAMAGED") {
      await tx.asset.update({
        where: { id: existing.assetId },
        data: { status: "DAMAGED", condition: "NON_FUNCTIONAL" },
      });
    } else if (issuedCount < existing.asset.quantity) {
      await tx.asset.update({
        where: { id: existing.assetId },
        data: { status: "AVAILABLE" },
      });
    }

    return updated;
  });
};

export const uploadAssignmentSignature = async (
  id: string,
  file?: Express.Multer.File
) => {
  if (!file) {
    throw new AppError(statusCode.badRequest, "Signature file is required");
  }
  if (!ALLOWED_SIGNATURE_MIMES.includes(file.mimetype)) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(
      statusCode.badRequest,
      "Only image or PDF files are allowed for signature"
    );
  }

  const existing = await prisma.assetAssignment.findUnique({ where: { id } });
  if (!existing) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.notFound, "Assignment not found");
  }

  fs.mkdirSync(SIGNATURE_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || file.filename) || ".png";
  const filename = `sig-${id}-${Date.now()}${ext}`;
  fs.copyFileSync(file.path, path.join(SIGNATURE_UPLOAD_DIR, filename));
  if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  removeLocalSignature(existing.signatureUrl);

  return prisma.assetAssignment.update({
    where: { id },
    data: { signatureUrl: `/uploads/signatures/${filename}` },
    include: ASSIGNMENT_INCLUDE,
  });
};

export const deleteAssignment = async (id: string) => {
  const existing = await prisma.assetAssignment.findUnique({
    where: { id },
    include: { asset: true },
  });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Assignment not found");
  }

  removeLocalSignature(existing.signatureUrl);

  await prisma.$transaction(async (tx) => {
    await tx.assetAssignment.delete({ where: { id } });

    if (existing.status === "ISSUED") {
      const remaining = await tx.assetAssignment.aggregate({
        where: { assetId: existing.assetId, status: "ISSUED" },
        _sum: { quantity: true },
      });
      if ((remaining._sum.quantity || 0) < existing.asset.quantity) {
        await tx.asset.update({
          where: { id: existing.assetId },
          data: { status: "AVAILABLE" },
        });
      }
    }
  });

  return { deleted: true };
};
