import fs from "fs";
import path from "path";
import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateInsuranceInput,
  ListInsuranceQuery,
  UpdateInsuranceInput,
} from "./insurance.validation";

const INSURANCE_UPLOAD_DIR = path.join(process.cwd(), "uploads", "insurance");
const ALLOWED_DOC_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
];

const POLICY_INCLUDE = {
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
  if (!publicPath || !publicPath.startsWith("/uploads/insurance/")) return;
  const fullPath = path.join(INSURANCE_UPLOAD_DIR, path.basename(publicPath));
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
};

export const computePolicyStatus = (
  startDate: Date,
  endDate: Date
): "ACTIVE" | "UPCOMING" | "EXPIRING_SOON" | "EXPIRED" => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(startDate);
  const end = new Date(endDate);
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  if (endDay < todayStart) return "EXPIRED";
  if (start > new Date(todayStart.getTime() + 86400000 - 1)) return "UPCOMING";

  const soon = new Date(todayStart.getTime() + 30 * 86400000);
  if (endDay <= soon) return "EXPIRING_SOON";
  return "ACTIVE";
};

const formatPolicy = (policy: any) => ({
  id: policy.id,
  insuranceCompany: policy.insuranceCompany,
  policyNumber: policy.policyNumber,
  policyType: policy.policyType,
  sumInsured: Number(policy.sumInsured),
  premium: Number(policy.premium),
  startDate: policy.startDate,
  endDate: policy.endDate,
  documentUrl: policy.documentUrl,
  notes: policy.notes,
  status: computePolicyStatus(policy.startDate, policy.endDate),
  assets: (policy.assets || []).map((pa: any) => pa.asset),
  coveredAssetCount: (policy.assets || []).length,
  createdAt: policy.createdAt,
  updatedAt: policy.updatedAt,
});

const syncAssetInsuredFlags = async (tx: any, assetIds: string[]) => {
  const uniqueIds = [...new Set(assetIds.filter(Boolean))];
  if (!uniqueIds.length) return;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (const assetId of uniqueIds) {
    const activeCover = await tx.insurancePolicyAsset.findFirst({
      where: {
        assetId,
        policy: { endDate: { gte: todayStart } },
      },
    });
    await tx.asset.update({
      where: { id: assetId },
      data: { isInsured: Boolean(activeCover) },
    });
  }
};

export const getInsuranceSummary = async () => {
  const policies = await prisma.insurancePolicy.findMany({
    select: { startDate: true, endDate: true, sumInsured: true, premium: true },
  });

  let activeCount = 0;
  let upcomingCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;
  let totalSumInsured = 0;
  let totalPremium = 0;

  for (const p of policies) {
    const s = computePolicyStatus(p.startDate, p.endDate);
    if (s === "ACTIVE") activeCount++;
    else if (s === "UPCOMING") upcomingCount++;
    else if (s === "EXPIRING_SOON") {
      activeCount++;
      expiringSoonCount++;
    } else if (s === "EXPIRED") expiredCount++;

    totalSumInsured += Number(p.sumInsured || 0);
    totalPremium += Number(p.premium || 0);
  }

  return {
    totalPolicies: policies.length,
    activeCount,
    upcomingCount,
    expiringSoonCount,
    expiredCount,
    totalSumInsured: Number(totalSumInsured.toFixed(2)),
    totalPremium: Number(totalPremium.toFixed(2)),
  };
};

export const createPolicy = async (body: CreateInsuranceInput) => {
  const dup = await prisma.insurancePolicy.findUnique({
    where: { policyNumber: body.policyNumber },
  });
  if (dup) {
    throw new AppError(statusCode.conflict, "Policy number already exists");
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

  const created = await prisma.$transaction(async (tx) => {
    const policy = await tx.insurancePolicy.create({
      data: {
        insuranceCompany: body.insuranceCompany,
        policyNumber: body.policyNumber,
        policyType: body.policyType,
        sumInsured: body.sumInsured,
        premium: body.premium,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
        notes: body.notes,
        assets: uniqueAssetIds.length
          ? { create: uniqueAssetIds.map((assetId) => ({ assetId })) }
          : undefined,
      },
      include: POLICY_INCLUDE,
    });

    await syncAssetInsuredFlags(tx, uniqueAssetIds);
    return policy;
  });

  return formatPolicy(created);
};

export const listPolicies = async (query: ListInsuranceQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;

  const where: any = {};
  if (query.policyType) where.policyType = query.policyType;
  if (query.search) {
    where.OR = [
      { insuranceCompany: { contains: query.search, mode: "insensitive" } },
      { policyNumber: { contains: query.search, mode: "insensitive" } },
      {
        assets: {
          some: {
            asset: {
              OR: [
                { name: { contains: query.search, mode: "insensitive" } },
                { assetTag: { contains: query.search, mode: "insensitive" } },
              ],
            },
          },
        },
      },
    ];
  }

  const [allPolicies, summary] = await Promise.all([
    prisma.insurancePolicy.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: POLICY_INCLUDE,
    }),
    getInsuranceSummary(),
  ]);

  let formatted = allPolicies.map(formatPolicy);
  if (query.status) {
    if (query.status === "ACTIVE") {
      formatted = formatted.filter(
        (p) => p.status === "ACTIVE" || p.status === "EXPIRING_SOON"
      );
    } else {
      formatted = formatted.filter((p) => p.status === query.status);
    }
  }

  const totalItems = formatted.length;
  const skip = (page - 1) * pageSize;
  const paged = formatted.slice(skip, skip + pageSize);

  return {
    policies: paged,
    summary,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    },
  };
};

export const getPolicyById = async (id: string) => {
  const policy = await prisma.insurancePolicy.findUnique({
    where: { id },
    include: POLICY_INCLUDE,
  });
  if (!policy) {
    throw new AppError(statusCode.notFound, "Insurance policy not found");
  }
  return formatPolicy(policy);
};

export const updatePolicy = async (id: string, body: UpdateInsuranceInput) => {
  const existing = await prisma.insurancePolicy.findUnique({
    where: { id },
    include: { assets: { select: { assetId: true } } },
  });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Insurance policy not found");
  }

  if (body.policyNumber && body.policyNumber !== existing.policyNumber) {
    const dup = await prisma.insurancePolicy.findUnique({
      where: { policyNumber: body.policyNumber },
    });
    if (dup) {
      throw new AppError(statusCode.conflict, "Policy number already exists");
    }
  }

  const nextStart = body.startDate ? new Date(body.startDate) : existing.startDate;
  const nextEnd = body.endDate ? new Date(body.endDate) : existing.endDate;
  if (nextEnd < nextStart) {
    throw new AppError(
      statusCode.badRequest,
      "Policy end date cannot be before start date"
    );
  }

  const previousAssetIds = existing.assets.map((a) => a.assetId);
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
      await tx.insurancePolicyAsset.deleteMany({ where: { policyId: id } });
      if (nextAssetIds.length > 0) {
        await tx.insurancePolicyAsset.createMany({
          data: nextAssetIds.map((assetId) => ({ policyId: id, assetId })),
        });
      }
    }

    const { assetIds: _omit, ...rest } = body;
    const policy = await tx.insurancePolicy.update({
      where: { id },
      data: {
        ...rest,
        startDate: nextStart,
        endDate: nextEnd,
      },
      include: POLICY_INCLUDE,
    });

    await syncAssetInsuredFlags(tx, [
      ...previousAssetIds,
      ...(nextAssetIds ?? []),
    ]);

    return policy;
  });

  return formatPolicy(updated);
};

export const uploadPolicyDocument = async (
  id: string,
  file?: Express.Multer.File
) => {
  if (!file) {
    throw new AppError(statusCode.badRequest, "Policy document is required");
  }
  if (!ALLOWED_DOC_MIMES.includes(file.mimetype)) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(
      statusCode.badRequest,
      "Only PDF or image files are allowed"
    );
  }

  const existing = await prisma.insurancePolicy.findUnique({ where: { id } });
  if (!existing) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.notFound, "Insurance policy not found");
  }

  fs.mkdirSync(INSURANCE_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || file.filename) || ".pdf";
  const filename = `policy-${id}-${Date.now()}${ext}`;
  fs.copyFileSync(file.path, path.join(INSURANCE_UPLOAD_DIR, filename));
  if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  removeLocalDoc(existing.documentUrl);

  const updated = await prisma.insurancePolicy.update({
    where: { id },
    data: { documentUrl: `/uploads/insurance/${filename}` },
    include: POLICY_INCLUDE,
  });

  return formatPolicy(updated);
};

export const removePolicyDocument = async (id: string) => {
  const existing = await prisma.insurancePolicy.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Insurance policy not found");
  }
  removeLocalDoc(existing.documentUrl);

  const updated = await prisma.insurancePolicy.update({
    where: { id },
    data: { documentUrl: null },
    include: POLICY_INCLUDE,
  });
  return formatPolicy(updated);
};

export const deletePolicy = async (id: string) => {
  const existing = await prisma.insurancePolicy.findUnique({
    where: { id },
    include: { assets: { select: { assetId: true } } },
  });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Insurance policy not found");
  }

  const affectedAssetIds = existing.assets.map((a) => a.assetId);
  removeLocalDoc(existing.documentUrl);

  await prisma.$transaction(async (tx) => {
    await tx.insurancePolicy.delete({ where: { id } });
    await syncAssetInsuredFlags(tx, affectedAssetIds);
  });

  return { deleted: true };
};
