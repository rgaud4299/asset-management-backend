import fs from "fs";
import path from "path";
import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateAmcContractInput,
  ListAmcContractsQuery,
  UpdateAmcContractInput,
  UpdateAmcStatusInput,
} from "./amcContract.validation";

const AMC_UPLOAD_DIR = path.join(process.cwd(), "uploads", "contracts");
const ALLOWED_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
];

const CONTRACT_INCLUDE = {
  vendor: {
    select: {
      id: true,
      name: true,
      code: true,
      contactPerson: true,
      phone: true,
      gstNumber: true,
    },
  },
  assets: {
    include: {
      asset: {
        select: {
          id: true,
          name: true,
          assetCode: true,
          assetTag: true,
          status: true,
        },
      },
    },
  },
} as const;

const removeLocalDoc = (publicPath: string | null) => {
  if (!publicPath || !publicPath.startsWith("/uploads/contracts/")) return;
  const fullPath = path.join(AMC_UPLOAD_DIR, path.basename(publicPath));
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
};

const formatContract = (c: any) => ({
  id: c.id,
  title: c.title,
  contractNumber: c.contractNumber,
  creationDate: c.creationDate,
  contractType: c.contractType,
  status: c.status,
  vendorId: c.vendorId,
  vendorName: c.vendorName,
  contactPerson: c.contactPerson,
  contactPhone: c.contactPhone,
  vendorAddress: c.vendorAddress,
  gstNumber: c.gstNumber,
  vendor: c.vendor,
  startDate: c.startDate,
  endDate: c.endDate,
  numberOfVisits: c.numberOfVisits,
  serviceFrequency: c.serviceFrequency,
  amount: c.amount !== null && c.amount !== undefined ? Number(c.amount) : null,
  paymentFrequency: c.paymentFrequency,
  paymentTerms: c.paymentTerms,
  coverageScope: c.coverageScope || [],
  documentUrl: c.documentUrl,
  remarks: c.remarks,
  assets: (c.assets || []).map((ca: any) => ca.asset),
  coveredAssetCount: (c.assets || []).length,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

export const createAmcContract = async (body: CreateAmcContractInput) => {
  const dup = await prisma.amcContract.findUnique({
    where: { contractNumber: body.contractNumber },
  });
  if (dup) {
    throw new AppError(statusCode.conflict, "Contract number already exists");
  }

  let vendorSnapshot = {
    vendorName: body.vendorName,
    contactPerson: body.contactPerson,
    contactPhone: body.contactPhone,
    vendorAddress: body.vendorAddress,
    gstNumber: body.gstNumber,
  };

  if (body.vendorId) {
    const vendor = await prisma.vendor.findUnique({
      where: { id: body.vendorId },
    });
    if (!vendor) throw new AppError(statusCode.notFound, "Vendor not found");
    vendorSnapshot = {
      vendorName: body.vendorName || vendor.name,
      contactPerson: body.contactPerson || vendor.contactPerson,
      contactPhone: body.contactPhone || vendor.phone,
      vendorAddress:
        body.vendorAddress ||
        `${vendor.streetAddress}, ${vendor.city}, ${vendor.state} - ${vendor.pinCode}`,
      gstNumber: body.gstNumber || vendor.gstNumber || undefined,
    };
  }

  const uniqueAssetIds = [...new Set(body.assetIds || [])];
  if (uniqueAssetIds.length > 0) {
    const found = await prisma.asset.count({
      where: { id: { in: uniqueAssetIds } },
    });
    if (found !== uniqueAssetIds.length) {
      throw new AppError(
        statusCode.notFound,
        "One or more selected assets were not found"
      );
    }
  }

  const created = await prisma.amcContract.create({
    data: {
      title: body.title,
      contractNumber: body.contractNumber,
      creationDate: body.creationDate ? new Date(body.creationDate) : new Date(),
      contractType: body.contractType,
      status: body.status,
      vendorId: body.vendorId,
      ...vendorSnapshot,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      numberOfVisits: body.numberOfVisits,
      serviceFrequency: body.serviceFrequency,
      amount: body.amount,
      paymentFrequency: body.paymentFrequency,
      paymentTerms: body.paymentTerms,
      coverageScope: [...new Set(body.coverageScope || [])],
      remarks: body.remarks,
      assets: uniqueAssetIds.length
        ? { create: uniqueAssetIds.map((assetId) => ({ assetId })) }
        : undefined,
    },
    include: CONTRACT_INCLUDE,
  });

  return formatContract(created);
};

export const listAmcContracts = async (query: ListAmcContractsQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.contractType) where.contractType = query.contractType;
  if (query.vendorId) where.vendorId = query.vendorId;
  if (query.search) {
    where.OR = [
      { contractNumber: { contains: query.search, mode: "insensitive" } },
      { title: { contains: query.search, mode: "insensitive" } },
      { vendorName: { contains: query.search, mode: "insensitive" } },
      { vendor: { name: { contains: query.search, mode: "insensitive" } } },
    ];
  }

  const [contracts, totalItems] = await Promise.all([
    prisma.amcContract.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: CONTRACT_INCLUDE,
    }),
    prisma.amcContract.count({ where }),
  ]);

  return {
    contracts: contracts.map(formatContract),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    },
  };
};

export const getAmcContractById = async (id: string) => {
  const contract = await prisma.amcContract.findUnique({
    where: { id },
    include: CONTRACT_INCLUDE,
  });
  if (!contract) {
    throw new AppError(statusCode.notFound, "AMC/CAMC contract not found");
  }
  return formatContract(contract);
};

export const updateAmcContract = async (
  id: string,
  body: UpdateAmcContractInput
) => {
  const existing = await prisma.amcContract.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "AMC/CAMC contract not found");
  }

  if (body.contractNumber && body.contractNumber !== existing.contractNumber) {
    const dup = await prisma.amcContract.findUnique({
      where: { contractNumber: body.contractNumber },
    });
    if (dup) {
      throw new AppError(statusCode.conflict, "Contract number already exists");
    }
  }

  if (body.vendorId && body.vendorId !== existing.vendorId) {
    const vendor = await prisma.vendor.findUnique({
      where: { id: body.vendorId },
    });
    if (!vendor) throw new AppError(statusCode.notFound, "Vendor not found");
  }

  const nextStart = body.startDate ? new Date(body.startDate) : existing.startDate;
  const nextEnd = body.endDate ? new Date(body.endDate) : existing.endDate;
  if (nextEnd < nextStart) {
    throw new AppError(
      statusCode.badRequest,
      "Contract end date cannot be before start date"
    );
  }

  let nextAssetIds: string[] | undefined;
  if (body.assetIds !== undefined) {
    nextAssetIds = [...new Set(body.assetIds)];
    if (nextAssetIds.length > 0) {
      const found = await prisma.asset.count({
        where: { id: { in: nextAssetIds } },
      });
      if (found !== nextAssetIds.length) {
        throw new AppError(
          statusCode.notFound,
          "One or more selected assets were not found"
        );
      }
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (nextAssetIds !== undefined) {
      await tx.amcContractAsset.deleteMany({ where: { contractId: id } });
      if (nextAssetIds.length > 0) {
        await tx.amcContractAsset.createMany({
          data: nextAssetIds.map((assetId) => ({ contractId: id, assetId })),
        });
      }
    }

    const { assetIds: _omit, ...rest } = body;
    return tx.amcContract.update({
      where: { id },
      data: {
        ...rest,
        creationDate: body.creationDate ? new Date(body.creationDate) : undefined,
        startDate: nextStart,
        endDate: nextEnd,
        coverageScope: body.coverageScope
          ? [...new Set(body.coverageScope)]
          : undefined,
      },
      include: CONTRACT_INCLUDE,
    });
  });

  return formatContract(updated);
};

export const updateAmcStatus = async (
  id: string,
  body: UpdateAmcStatusInput
) => {
  const existing = await prisma.amcContract.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "AMC/CAMC contract not found");
  }

  const updated = await prisma.amcContract.update({
    where: { id },
    data: { status: body.status },
    include: CONTRACT_INCLUDE,
  });
  return formatContract(updated);
};

export const uploadContractDocument = async (
  id: string,
  file?: Express.Multer.File
) => {
  if (!file) {
    throw new AppError(statusCode.badRequest, "Contract document is required");
  }
  if (!ALLOWED_MIMES.includes(file.mimetype)) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(
      statusCode.badRequest,
      "Only PDF or image files are allowed"
    );
  }

  const existing = await prisma.amcContract.findUnique({ where: { id } });
  if (!existing) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.notFound, "AMC/CAMC contract not found");
  }

  fs.mkdirSync(AMC_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || file.filename) || ".pdf";
  const filename = `contract-${id}-${Date.now()}${ext}`;
  fs.copyFileSync(file.path, path.join(AMC_UPLOAD_DIR, filename));
  if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  removeLocalDoc(existing.documentUrl);

  const updated = await prisma.amcContract.update({
    where: { id },
    data: { documentUrl: `/uploads/contracts/${filename}` },
    include: CONTRACT_INCLUDE,
  });
  return formatContract(updated);
};

export const removeContractDocument = async (id: string) => {
  const existing = await prisma.amcContract.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "AMC/CAMC contract not found");
  }
  removeLocalDoc(existing.documentUrl);

  const updated = await prisma.amcContract.update({
    where: { id },
    data: { documentUrl: null },
    include: CONTRACT_INCLUDE,
  });
  return formatContract(updated);
};

export const deleteAmcContract = async (id: string) => {
  const existing = await prisma.amcContract.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "AMC/CAMC contract not found");
  }

  removeLocalDoc(existing.documentUrl);
  await prisma.amcContract.delete({ where: { id } });
  return { deleted: true };
};
