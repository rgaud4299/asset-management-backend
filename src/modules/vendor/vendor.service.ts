import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateVendorInput,
  ListVendorsQuery,
  ToggleVendorStatusInput,
  UpdateVendorInput,
} from "./vendor.validation";

export const generateNextVendorCode = async (): Promise<string> => {
  const existing = await prisma.vendor.findMany({
    select: { code: true },
  });

  let maxNum = 0;
  for (const row of existing) {
    const match = /^VND-(\d+)$/i.exec(row.code);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }

  return `VND-${String(maxNum + 1).padStart(4, "0")}`;
};

export const createVendor = async (body: CreateVendorInput) => {
  const code = body.code || (await generateNextVendorCode());

  const [dupCode, dupEmail, dupGst, dupPan] = await Promise.all([
    prisma.vendor.findUnique({ where: { code } }),
    prisma.vendor.findUnique({ where: { email: body.email } }),
    body.gstNumber
      ? prisma.vendor.findUnique({ where: { gstNumber: body.gstNumber } })
      : Promise.resolve(null),
    prisma.vendor.findUnique({ where: { panNumber: body.panNumber } }),
  ]);

  if (dupCode) throw new AppError(statusCode.conflict, "Vendor code already exists");
  if (dupEmail) throw new AppError(statusCode.conflict, "Vendor email already exists");
  if (dupGst) throw new AppError(statusCode.conflict, "GST number already exists");
  if (dupPan) throw new AppError(statusCode.conflict, "PAN number already exists");

  return prisma.vendor.create({
    data: {
      ...body,
      gstNumber: body.gstNumber || undefined,
      code,
      isActive: body.isActive ?? true,
    },
  });
};

export const listVendors = async (query: ListVendorsQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.vendorType) where.vendorType = query.vendorType;
  if (query.isActive !== undefined) {
    where.isActive =
      typeof query.isActive === "boolean"
        ? query.isActive
        : String(query.isActive) === "true";
  }
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { code: { contains: query.search, mode: "insensitive" } },
      { contactPerson: { contains: query.search, mode: "insensitive" } },
      { gstNumber: { contains: query.search, mode: "insensitive" } },
      { city: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [vendors, totalItems] = await Promise.all([
    prisma.vendor.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
    }),
    prisma.vendor.count({ where }),
  ]);

  return {
    vendors,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
};

export const getVendorById = async (id: string) => {
  const vendor = await prisma.vendor.findUnique({ where: { id } });
  if (!vendor) {
    throw new AppError(statusCode.notFound, "Vendor not found");
  }
  return vendor;
};

export const updateVendor = async (id: string, body: UpdateVendorInput) => {
  const existing = await prisma.vendor.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Vendor not found");
  }

  if (body.code && body.code !== existing.code) {
    const dup = await prisma.vendor.findUnique({ where: { code: body.code } });
    if (dup) throw new AppError(statusCode.conflict, "Vendor code already exists");
  }
  if (body.email && body.email !== existing.email) {
    const dup = await prisma.vendor.findUnique({ where: { email: body.email } });
    if (dup) throw new AppError(statusCode.conflict, "Vendor email already exists");
  }
  if (body.gstNumber && body.gstNumber !== existing.gstNumber) {
    const dup = await prisma.vendor.findUnique({
      where: { gstNumber: body.gstNumber },
    });
    if (dup) throw new AppError(statusCode.conflict, "GST number already exists");
  }
  if (body.panNumber && body.panNumber !== existing.panNumber) {
    const dup = await prisma.vendor.findUnique({
      where: { panNumber: body.panNumber },
    });
    if (dup) throw new AppError(statusCode.conflict, "PAN number already exists");
  }

  return prisma.vendor.update({
    where: { id },
    data: body,
  });
};

export const toggleVendorStatus = async (
  id: string,
  body: ToggleVendorStatusInput
) => {
  const existing = await prisma.vendor.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Vendor not found");
  }

  return prisma.vendor.update({
    where: { id },
    data: { isActive: body.isActive },
  });
};

export const deleteVendor = async (id: string) => {
  const existing = await prisma.vendor.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Vendor not found");
  }

  await prisma.vendor.delete({ where: { id } });
  return { deleted: true };
};
