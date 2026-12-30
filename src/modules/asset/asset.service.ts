import fs from "fs";
import path from "path";
import * as XLSX from "xlsx";
import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateAssetInput,
  ListAssetsQuery,
  UpdateAssetInput,
  UpdateAssetStatusInput,
} from "./asset.validation";

const ASSET_UPLOAD_DIR = path.join(process.cwd(), "uploads", "assets");

const ASSET_INCLUDE = {
  category: { select: { id: true, name: true, code: true, isActive: true } },
  subcategory: { select: { id: true, name: true, code: true, isActive: true } },
  vendor: { select: { id: true, name: true, code: true, vendorType: true } },
  location: { select: { id: true, name: true, code: true, isActive: true } },
  assignments: {
    where: { status: "ISSUED" as const },
    select: { id: true, quantity: true, employeeId: true },
  },
  insurancePolicies: {
    select: {
      policy: {
        select: {
          id: true,
          insuranceCompany: true,
          policyNumber: true,
          policyType: true,
          startDate: true,
          endDate: true,
        },
      },
    },
  },
} as const;

const ALLOWED_INVOICE_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
];

const removeLocalFile = (publicPath: string | null) => {
  if (!publicPath || !publicPath.startsWith("/uploads/assets/")) return;
  const fullPath = path.join(ASSET_UPLOAD_DIR, path.basename(publicPath));
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
};

export const calculateBookValue = (
  purchaseCost?: number | null,
  depreciationRate?: number | null,
  purchaseDate?: Date | null,
  method: "STRAIGHT_LINE" | "WRITTEN_DOWN_VALUE" = "STRAIGHT_LINE"
): number | null => {
  if (purchaseCost === null || purchaseCost === undefined) return null;
  const cost = Number(purchaseCost);
  if (Number.isNaN(cost) || cost < 0) return null;
  if (!depreciationRate || Number(depreciationRate) <= 0 || !purchaseDate) {
    return Number(cost.toFixed(2));
  }

  const rate = Number(depreciationRate) / 100;
  const msElapsed = Math.max(0, Date.now() - purchaseDate.getTime());
  const yearsElapsed = msElapsed / (365.25 * 24 * 60 * 60 * 1000);

  let value = cost;
  if (method === "WRITTEN_DOWN_VALUE") {
    value = cost * Math.pow(Math.max(0, 1 - rate), yearsElapsed);
  } else {
    value = cost * Math.max(0, 1 - rate * yearsElapsed);
  }
  return Number(Math.max(0, value).toFixed(2));
};

export const generateNextAssetCodes = async () => {
  const existing = await prisma.asset.findMany({
    select: { assetCode: true, assetTag: true },
  });

  let maxCode = 0;
  let maxTag = 0;
  for (const row of existing) {
    const mc = /^AST-(\d+)$/i.exec(row.assetCode);
    if (mc && Number(mc[1]) > maxCode) maxCode = Number(mc[1]);
    const mt = /^TAG-(\d+)$/i.exec(row.assetTag);
    if (mt && Number(mt[1]) > maxTag) maxTag = Number(mt[1]);
  }
  const next = Math.max(maxCode, maxTag) + 1;
  return {
    assetCode: `AST-${String(next).padStart(5, "0")}`,
    assetTag: `TAG-${String(next).padStart(5, "0")}`,
  };
};

const formatAsset = (asset: any) => {
  const activeAssignments = Array.isArray(asset.assignments)
    ? asset.assignments
    : [];
  const assignedQuantity = activeAssignments.reduce(
    (sum: number, a: any) => sum + (Number(a.quantity) || 0),
    0
  );
  const availableQuantity = Math.max(0, (asset.quantity || 0) - assignedQuantity);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const activePolicies = (Array.isArray(asset.insurancePolicies)
    ? asset.insurancePolicies
    : []
  )
    .map((ip: any) => ip.policy)
    .filter((p: any) => p && new Date(p.endDate) >= todayStart);
  const isInsured = activePolicies.length > 0;

  const { assignments: _omit, insurancePolicies: _omitIns, ...rest } = asset;
  return {
    ...rest,
    isInsured,
    activeInsurancePolicy: activePolicies[0] || null,
    purchaseCost:
      asset.purchaseCost !== null && asset.purchaseCost !== undefined
        ? Number(asset.purchaseCost)
        : null,
    depreciationRate:
      asset.depreciationRate !== null && asset.depreciationRate !== undefined
        ? Number(asset.depreciationRate)
        : null,
    currentBookValue:
      asset.currentBookValue !== null && asset.currentBookValue !== undefined
        ? Number(asset.currentBookValue)
        : null,
    assignedQuantity,
    availableQuantity,
  };
};

export const createAsset = async (body: CreateAssetInput) => {
  const nextCodes = await generateNextAssetCodes();
  const assetCode = body.assetCode || nextCodes.assetCode;
  const assetTag = body.assetTag || nextCodes.assetTag;

  const [category, location, dupCode, dupTag] = await Promise.all([
    prisma.category.findUnique({ where: { id: body.categoryId } }),
    prisma.location.findUnique({ where: { id: body.locationId } }),
    prisma.asset.findUnique({ where: { assetCode } }),
    prisma.asset.findUnique({ where: { assetTag } }),
  ]);

  if (!category) throw new AppError(statusCode.notFound, "Category not found");
  if (!location) throw new AppError(statusCode.notFound, "Location not found");
  if (dupCode) throw new AppError(statusCode.conflict, "Asset ID already exists");
  if (dupTag) throw new AppError(statusCode.conflict, "Asset tag already exists");

  if (body.subcategoryId) {
    const sub = await prisma.subcategory.findUnique({
      where: { id: body.subcategoryId },
    });
    if (!sub) {
      throw new AppError(statusCode.notFound, "Subcategory not found");
    }
    if (sub.categoryId !== body.categoryId) {
      throw new AppError(
        statusCode.badRequest,
        "Subcategory does not belong to the selected category"
      );
    }
  }

  if (body.vendorId) {
    const vendor = await prisma.vendor.findUnique({
      where: { id: body.vendorId },
    });
    if (!vendor) throw new AppError(statusCode.notFound, "Vendor not found");
  }

  if (body.serialNumber) {
    const dupSerial = await prisma.asset.findUnique({
      where: { serialNumber: body.serialNumber },
    });
    if (dupSerial) {
      throw new AppError(statusCode.conflict, "Serial number already exists");
    }
  }

  const purchaseDate = body.purchaseDate ? new Date(body.purchaseDate) : null;
  const currentBookValue = calculateBookValue(
    body.purchaseCost,
    body.depreciationRate,
    purchaseDate,
    body.depreciationMethod
  );

  const created = await prisma.asset.create({
    data: {
      assetCode,
      assetTag,
      name: body.name,
      categoryId: body.categoryId,
      subcategoryId: body.subcategoryId,
      assetType: body.assetType,
      condition: body.condition,
      brand: body.brand,
      model: body.model,
      serialNumber: body.serialNumber,
      description: body.description,
      purchaseDate,
      quantity: body.quantity,
      invoiceNumber: body.invoiceNumber,
      vendorId: body.vendorId,
      poNumber: body.poNumber,
      purchaseCost: body.purchaseCost,
      depreciationFrequency: body.depreciationFrequency,
      depreciationMethod: body.depreciationMethod,
      depreciationRate: body.depreciationRate,
      currentBookValue,
      warrantyStartDate: body.warrantyStartDate
        ? new Date(body.warrantyStartDate)
        : null,
      warrantyEndDate: body.warrantyEndDate
        ? new Date(body.warrantyEndDate)
        : null,
      locationId: body.locationId,
      status: body.status,
      isActive: true,
      isInsured: false,
    },
    include: ASSET_INCLUDE,
  });

  return formatAsset(created);
};

export const listAssets = async (query: ListAssetsQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.subcategoryId) where.subcategoryId = query.subcategoryId;
  if (query.locationId) where.locationId = query.locationId;
  if (query.vendorId) where.vendorId = query.vendorId;
  if (query.isActive !== undefined) {
    where.isActive =
      typeof query.isActive === "boolean"
        ? query.isActive
        : String(query.isActive) === "true";
  }
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { assetCode: { contains: query.search, mode: "insensitive" } },
      { assetTag: { contains: query.search, mode: "insensitive" } },
      { brand: { contains: query.search, mode: "insensitive" } },
      { model: { contains: query.search, mode: "insensitive" } },
      { serialNumber: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [assets, totalItems] = await Promise.all([
    prisma.asset.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: ASSET_INCLUDE,
    }),
    prisma.asset.count({ where }),
  ]);

  return {
    assets: assets.map(formatAsset),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
};

export const getAssetById = async (id: string) => {
  const asset = await prisma.asset.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true, code: true, isActive: true } },
      subcategory: {
        select: { id: true, name: true, code: true, isActive: true },
      },
      vendor: { select: { id: true, name: true, code: true, vendorType: true } },
      location: { select: { id: true, name: true, code: true, isActive: true } },
      assignments: {
        orderBy: { assignedDate: "desc" },
        include: {
          employee: { select: { id: true, name: true, designation: true } },
          department: { select: { id: true, name: true, code: true } },
        },
      },
    },
  });

  if (!asset) {
    throw new AppError(statusCode.notFound, "Asset not found");
  }

  const assignedQuantity = asset.assignments
    .filter((a) => a.status === "ISSUED")
    .reduce((sum, a) => sum + a.quantity, 0);
  const availableQuantity = Math.max(0, asset.quantity - assignedQuantity);

  return {
    ...asset,
    purchaseCost:
      asset.purchaseCost !== null ? Number(asset.purchaseCost) : null,
    depreciationRate:
      asset.depreciationRate !== null ? Number(asset.depreciationRate) : null,
    currentBookValue:
      asset.currentBookValue !== null ? Number(asset.currentBookValue) : null,
    assignedQuantity,
    availableQuantity,
  };
};

export const updateAsset = async (id: string, body: UpdateAssetInput) => {
  const existing = await prisma.asset.findUnique({
    where: { id },
    include: {
      assignments: { where: { status: "ISSUED" }, select: { quantity: true } },
    },
  });
  if (!existing) throw new AppError(statusCode.notFound, "Asset not found");

  const nextCategoryId = body.categoryId ?? existing.categoryId;
  if (body.categoryId && body.categoryId !== existing.categoryId) {
    const cat = await prisma.category.findUnique({
      where: { id: body.categoryId },
    });
    if (!cat) throw new AppError(statusCode.notFound, "Category not found");
  }

  const nextSubcategoryId =
    body.subcategoryId !== undefined
      ? body.subcategoryId
      : existing.subcategoryId;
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

  if (body.locationId && body.locationId !== existing.locationId) {
    const loc = await prisma.location.findUnique({
      where: { id: body.locationId },
    });
    if (!loc) throw new AppError(statusCode.notFound, "Location not found");
  }

  if (body.vendorId && body.vendorId !== existing.vendorId) {
    const vendor = await prisma.vendor.findUnique({
      where: { id: body.vendorId },
    });
    if (!vendor) throw new AppError(statusCode.notFound, "Vendor not found");
  }

  if (body.assetCode && body.assetCode !== existing.assetCode) {
    const dup = await prisma.asset.findUnique({
      where: { assetCode: body.assetCode },
    });
    if (dup) throw new AppError(statusCode.conflict, "Asset ID already exists");
  }

  if (body.assetTag && body.assetTag !== existing.assetTag) {
    const dup = await prisma.asset.findUnique({
      where: { assetTag: body.assetTag },
    });
    if (dup) throw new AppError(statusCode.conflict, "Asset tag already exists");
  }

  if (body.serialNumber && body.serialNumber !== existing.serialNumber) {
    const dup = await prisma.asset.findUnique({
      where: { serialNumber: body.serialNumber },
    });
    if (dup) {
      throw new AppError(statusCode.conflict, "Serial number already exists");
    }
  }

  const activeAssigned = existing.assignments.reduce(
    (s, a) => s + a.quantity,
    0
  );
  if (body.quantity !== undefined && body.quantity < activeAssigned) {
    throw new AppError(
      statusCode.badRequest,
      `Quantity cannot be less than currently assigned quantity (${activeAssigned})`
    );
  }

  const nextStart =
    body.warrantyStartDate !== undefined
      ? body.warrantyStartDate
        ? new Date(body.warrantyStartDate)
        : null
      : existing.warrantyStartDate;
  const nextEnd =
    body.warrantyEndDate !== undefined
      ? body.warrantyEndDate
        ? new Date(body.warrantyEndDate)
        : null
      : existing.warrantyEndDate;
  if (nextStart && nextEnd && nextEnd < nextStart) {
    throw new AppError(
      statusCode.badRequest,
      "Warranty end date cannot be before warranty start date"
    );
  }

  const nextPurchaseDate =
    body.purchaseDate !== undefined
      ? body.purchaseDate
        ? new Date(body.purchaseDate)
        : null
      : existing.purchaseDate;
  const nextCost =
    body.purchaseCost !== undefined
      ? body.purchaseCost
      : existing.purchaseCost !== null
      ? Number(existing.purchaseCost)
      : null;
  const nextRate =
    body.depreciationRate !== undefined
      ? body.depreciationRate
      : existing.depreciationRate !== null
      ? Number(existing.depreciationRate)
      : null;
  const nextMethod = body.depreciationMethod ?? existing.depreciationMethod;

  const data: any = { ...body };
  if (body.purchaseDate !== undefined) data.purchaseDate = nextPurchaseDate;
  if (body.warrantyStartDate !== undefined) data.warrantyStartDate = nextStart;
  if (body.warrantyEndDate !== undefined) data.warrantyEndDate = nextEnd;
  data.currentBookValue = calculateBookValue(
    nextCost,
    nextRate,
    nextPurchaseDate,
    nextMethod
  );

  const updated = await prisma.asset.update({
    where: { id },
    data,
    include: ASSET_INCLUDE,
  });
  return formatAsset(updated);
};

export const updateAssetStatus = async (
  id: string,
  body: UpdateAssetStatusInput
) => {
  const existing = await prisma.asset.findUnique({ where: { id } });
  if (!existing) throw new AppError(statusCode.notFound, "Asset not found");

  const updated = await prisma.asset.update({
    where: { id },
    data: { status: body.status },
    include: ASSET_INCLUDE,
  });
  return formatAsset(updated);
};

export const uploadAssetPhoto = async (
  id: string,
  file?: Express.Multer.File
) => {
  if (!file) throw new AppError(statusCode.badRequest, "Asset photo is required");
  if (!file.mimetype.startsWith("image/")) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.badRequest, "Only image files are allowed");
  }

  const existing = await prisma.asset.findUnique({ where: { id } });
  if (!existing) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.notFound, "Asset not found");
  }

  fs.mkdirSync(ASSET_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || file.filename) || ".jpg";
  const filename = `photo-${id}-${Date.now()}${ext}`;
  fs.copyFileSync(file.path, path.join(ASSET_UPLOAD_DIR, filename));
  if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  removeLocalFile(existing.photoUrl);

  const updated = await prisma.asset.update({
    where: { id },
    data: { photoUrl: `/uploads/assets/${filename}` },
    include: ASSET_INCLUDE,
  });
  return formatAsset(updated);
};

export const uploadAssetInvoice = async (
  id: string,
  file?: Express.Multer.File
) => {
  if (!file) {
    throw new AppError(statusCode.badRequest, "Invoice file is required");
  }
  if (!ALLOWED_INVOICE_MIMES.includes(file.mimetype)) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(
      statusCode.badRequest,
      "Only PDF or image files are allowed for invoice"
    );
  }

  const existing = await prisma.asset.findUnique({ where: { id } });
  if (!existing) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError(statusCode.notFound, "Asset not found");
  }

  fs.mkdirSync(ASSET_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || file.filename) || ".pdf";
  const filename = `invoice-${id}-${Date.now()}${ext}`;
  fs.copyFileSync(file.path, path.join(ASSET_UPLOAD_DIR, filename));
  if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  removeLocalFile(existing.invoiceUrl);

  const updated = await prisma.asset.update({
    where: { id },
    data: { invoiceUrl: `/uploads/assets/${filename}` },
    include: ASSET_INCLUDE,
  });
  return formatAsset(updated);
};

export const deleteAsset = async (id: string) => {
  const existing = await prisma.asset.findUnique({
    where: { id },
    include: {
      assignments: { where: { status: "ISSUED" }, select: { id: true } },
    },
  });
  if (!existing) throw new AppError(statusCode.notFound, "Asset not found");

  if (existing.assignments.length > 0) {
    throw new AppError(
      statusCode.conflict,
      "Cannot delete asset with active issued assignments"
    );
  }

  removeLocalFile(existing.photoUrl);
  removeLocalFile(existing.invoiceUrl);

  await prisma.$transaction(async (tx) => {
    await tx.assetAssignment.deleteMany({ where: { assetId: id } });
    await tx.asset.delete({ where: { id } });
  });

  return { deleted: true };
};

// ─── Bulk Asset Template & Upload (CSV / Excel) ──────────────────────────────
export const BULK_ASSET_HEADERS = [
  "Asset Name *",
  "Brand *",
  "Model",
  "Serial Number",
  "Purchase Cost",
  "Purchase Quantity",
  "Invoice Number",
  "Vendor",
  "PO Number",
  "Location *",
  "Building",
  "Floor",
  "Room",
  "Purchase Date (YYYY-MM-DD) *",
  "Warranty Start Date (YYYY-MM-DD)",
  "Warranty End Date (YYYY-MM-DD)",
] as const;

export const getBulkAssetTemplateCsv = () => {
  return `${BULK_ASSET_HEADERS.join(",")}\n`;
};

const VALID_CONDITIONS = new Set([
  "GOOD",
  "OPERATIONAL",
  "EXCELLENT",
  "POOR",
  "OLD_BUT_FUNCTIONAL",
  "NON_FUNCTIONAL",
]);
const VALID_STATUSES = new Set([
  "AVAILABLE",
  "ASSIGNED",
  "UNDER_MAINTENANCE",
  "DAMAGED",
  "LOST",
  "STOLEN",
  "RETIRED",
  "DISPOSED",
]);
const VALID_DEP_FREQ = new Set(["YEARLY", "MONTHLY", "QUARTERLY"]);
const VALID_DEP_METHOD = new Set(["STRAIGHT_LINE", "WRITTEN_DOWN_VALUE"]);

const parseExcelDate = (raw: unknown): Date | undefined => {
  if (raw === undefined || raw === null || String(raw).trim() === "") return undefined;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  if (typeof raw === "number") {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed) return new Date(parsed.y, parsed.m - 1, parsed.d);
  }
  const d = new Date(String(raw).trim());
  return Number.isNaN(d.getTime()) ? undefined : d;
};

const normalizeKey = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLowerCase();

export const bulkUploadAssets = async (
  file: Express.Multer.File | undefined,
  options: {
    categoryId?: string;
    assetType?: string;
  }
) => {
  if (!file) {
    throw new AppError(statusCode.badRequest, "CSV or Excel file is required");
  }

  const cleanup = () => {
    if (file.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // ignore cleanup error
      }
    }
  };

  try {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (![".csv", ".xlsx", ".xls"].includes(ext)) {
      throw new AppError(
        statusCode.badRequest,
        "Only CSV, XLSX, or XLS files are allowed"
      );
    }

    const categoryId = String(options.categoryId || "").trim();
    if (!categoryId) {
      throw new AppError(statusCode.badRequest, "Target category is required");
    }

    const rawType = String(options.assetType || "PHYSICAL")
      .trim()
      .toUpperCase();
    if (!["PHYSICAL", "DIGITAL"].includes(rawType)) {
      throw new AppError(
        statusCode.badRequest,
        "Asset type must be PHYSICAL or DIGITAL"
      );
    }
    const assetType = rawType as "PHYSICAL" | "DIGITAL";

    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!category) {
      throw new AppError(statusCode.notFound, "Target category not found");
    }

    // Parse spreadsheet
    const workbook = XLSX.readFile(file.path, { cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new AppError(statusCode.badRequest, "Uploaded file has no sheets");
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
      raw: true,
    });

    if (!rawRows.length) {
      throw new AppError(
        statusCode.badRequest,
        "Uploaded file contains no asset rows"
      );
    }

    // Preload lookup maps
    const [subcategories, locations, vendors, existingAssets] = await Promise.all([
      prisma.subcategory.findMany({
        where: { categoryId },
        select: { id: true, name: true, code: true },
      }),
      prisma.location.findMany({
        select: { id: true, name: true, code: true },
      }),
      prisma.vendor.findMany({
        select: { id: true, name: true, code: true },
      }),
      prisma.asset.findMany({
        select: { assetCode: true, assetTag: true, serialNumber: true },
      }),
    ]);

    const subByKey = new Map<string, string>();
    for (const s of subcategories) {
      subByKey.set(normalizeKey(s.name), s.id);
      subByKey.set(normalizeKey(s.code), s.id);
    }

    const locByKey = new Map<string, string>();
    for (const l of locations) {
      locByKey.set(normalizeKey(l.name), l.id);
      locByKey.set(normalizeKey(l.code), l.id);
    }

    const vendorByKey = new Map<string, string>();
    for (const v of vendors) {
      vendorByKey.set(normalizeKey(v.name), v.id);
      vendorByKey.set(normalizeKey(v.code), v.id);
    }

    const usedCodes = new Set<string>();
    const usedTags = new Set<string>();
    const usedSerials = new Set<string>();
    let maxSeq = 0;

    for (const a of existingAssets) {
      usedCodes.add(a.assetCode.toLowerCase());
      usedTags.add(a.assetTag.toLowerCase());
      if (a.serialNumber) usedSerials.add(a.serialNumber.toLowerCase());
      const mc = /^AST-(\d+)$/i.exec(a.assetCode);
      if (mc && Number(mc[1]) > maxSeq) maxSeq = Number(mc[1]);
      const mt = /^TAG-(\d+)$/i.exec(a.assetTag);
      if (mt && Number(mt[1]) > maxSeq) maxSeq = Number(mt[1]);
    }

    const allocateNextCode = () => {
      maxSeq += 1;
      return {
        assetCode: `AST-${String(maxSeq).padStart(5, "0")}`,
        assetTag: `TAG-${String(maxSeq).padStart(5, "0")}`,
      };
    };

    const created: any[] = [];
    const errors: Array<{ row: number; name: string; message: string }> = [];

    for (let i = 0; i < rawRows.length; i++) {
      const rowNum = i + 2; // row 1 = headers
      const raw = rawRows[i];

      // Normalize header keys case-insensitively (strip *, (YYYY-MM-DD), spaces, underscores, dashes)
      const obj: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(raw)) {
        const cleanKey = k
          .trim()
          .toLowerCase()
          .replace(/\(.*?\)/g, "")
          .replace(/\*/g, "")
          .replace(/[\s_-]+/g, "");
        obj[cleanKey] = v;
      }

      const pick = (...keys: string[]) => {
        for (const k of keys) {
          const val =
            obj[
              k
                .toLowerCase()
                .replace(/\(.*?\)/g, "")
                .replace(/\*/g, "")
                .replace(/[\s_-]+/g, "")
            ];
          if (val !== undefined && val !== null && String(val).trim() !== "") {
            return val;
          }
        }
        return undefined;
      };

      const name = String(pick("name", "assetname") || "").trim();
      if (!name || name.length < 2) {
        errors.push({
          row: rowNum,
          name: name || "(empty)",
          message: "Asset Name is required (min 2 characters)",
        });
        continue;
      }

      const brandRaw = pick("brand");
      const brand = brandRaw !== undefined ? String(brandRaw).trim() : "";
      if (!brand) {
        errors.push({
          row: rowNum,
          name,
          message: "Brand is required",
        });
        continue;
      }

      // Resolve location from row
      const locText = pick("location", "locationname", "locationcode");
      if (locText === undefined) {
        errors.push({
          row: rowNum,
          name,
          message: "Location is required in CSV/Excel row",
        });
        continue;
      }
      const resolvedLocationId = locByKey.get(normalizeKey(locText));
      if (!resolvedLocationId) {
        errors.push({
          row: rowNum,
          name,
          message: `Location "${String(locText).trim()}" not found`,
        });
        continue;
      }

      // Resolve optional subcategory
      const subText = pick("subcategory", "subcategoryname", "subcategorycode");
      let resolvedSubcategoryId: string | undefined;
      if (subText !== undefined) {
        const matched = subByKey.get(normalizeKey(subText));
        if (!matched) {
          errors.push({
            row: rowNum,
            name,
            message: `Subcategory "${String(subText).trim()}" not found in selected category`,
          });
          continue;
        }
        resolvedSubcategoryId = matched;
      }

      // Resolve optional vendor
      const vendorText = pick("vendor", "vendorname", "vendorcode");
      let resolvedVendorId: string | undefined;
      if (vendorText !== undefined) {
        const matched = vendorByKey.get(normalizeKey(vendorText));
        if (!matched) {
          errors.push({
            row: rowNum,
            name,
            message: `Vendor "${String(vendorText).trim()}" not found`,
          });
          continue;
        }
        resolvedVendorId = matched;
      }

      // Codes & duplicates
      const autoCodes = allocateNextCode();
      const assetCode = String(pick("assetcode", "assetid") || autoCodes.assetCode).trim();
      const assetTag = String(pick("assettag", "tag") || autoCodes.assetTag).trim();
      const serialRaw = pick("serialnumber", "serial");
      const serialNumber = serialRaw !== undefined ? String(serialRaw).trim() : undefined;

      if (usedCodes.has(assetCode.toLowerCase())) {
        errors.push({ row: rowNum, name, message: `Duplicate asset code "${assetCode}"` });
        continue;
      }
      if (usedTags.has(assetTag.toLowerCase())) {
        errors.push({ row: rowNum, name, message: `Duplicate asset tag "${assetTag}"` });
        continue;
      }
      if (serialNumber && usedSerials.has(serialNumber.toLowerCase())) {
        errors.push({
          row: rowNum,
          name,
          message: `Duplicate serial number "${serialNumber}"`,
        });
        continue;
      }

      // Numbers
      const qtyRaw = pick("purchasequantity", "quantity", "qty");
      const quantity = qtyRaw !== undefined ? Number(qtyRaw) : 1;
      if (!Number.isInteger(quantity) || quantity < 1) {
        errors.push({ row: rowNum, name, message: "Purchase Quantity must be a whole number >= 1" });
        continue;
      }

      const costRaw = pick("purchasecost", "cost", "price");
      const purchaseCost = costRaw !== undefined ? Number(costRaw) : undefined;
      if (purchaseCost !== undefined && (Number.isNaN(purchaseCost) || purchaseCost < 0)) {
        errors.push({ row: rowNum, name, message: "Purchase cost cannot be negative" });
        continue;
      }

      const depRateRaw = pick("depreciationrate");
      const depreciationRate = depRateRaw !== undefined ? Number(depRateRaw) : undefined;
      if (
        depreciationRate !== undefined &&
        (Number.isNaN(depreciationRate) || depreciationRate < 0 || depreciationRate > 100)
      ) {
        errors.push({
          row: rowNum,
          name,
          message: "Depreciation rate must be between 0 and 100",
        });
        continue;
      }

      // Enums
      const condRaw = String(pick("condition") || "GOOD").trim().toUpperCase();
      const condition = (VALID_CONDITIONS.has(condRaw) ? condRaw : "GOOD") as any;
      const statusRaw = String(pick("status") || "AVAILABLE").trim().toUpperCase();
      const status = (VALID_STATUSES.has(statusRaw) ? statusRaw : "AVAILABLE") as any;
      const depFreqRaw = String(pick("depreciationfrequency") || "YEARLY").trim().toUpperCase();
      const depreciationFrequency = (VALID_DEP_FREQ.has(depFreqRaw) ? depFreqRaw : "YEARLY") as any;
      const depMethodRaw = String(pick("depreciationmethod") || "STRAIGHT_LINE").trim().toUpperCase();
      const depreciationMethod = (VALID_DEP_METHOD.has(depMethodRaw) ? depMethodRaw : "STRAIGHT_LINE") as
        | "STRAIGHT_LINE"
        | "WRITTEN_DOWN_VALUE";

      const purchaseDateRaw = pick("purchasedate");
      if (purchaseDateRaw === undefined) {
        errors.push({
          row: rowNum,
          name,
          message: "Purchase Date (YYYY-MM-DD) is required",
        });
        continue;
      }
      const purchaseDate = parseExcelDate(purchaseDateRaw);
      if (!purchaseDate) {
        errors.push({
          row: rowNum,
          name,
          message: "Enter a valid Purchase Date (YYYY-MM-DD)",
        });
        continue;
      }
      const warrantyStartDate = parseExcelDate(pick("warrantystartdate"));
      const warrantyEndDate = parseExcelDate(pick("warrantyenddate"));

      if (warrantyStartDate && warrantyEndDate && warrantyEndDate < warrantyStartDate) {
        errors.push({
          row: rowNum,
          name,
          message: "Warranty end date cannot be before warranty start date",
        });
        continue;
      }

      const isInsured = false;

      const currentBookValue = calculateBookValue(
        purchaseCost ?? null,
        depreciationRate ?? null,
        purchaseDate ?? null,
        depreciationMethod
      );

      try {
        const asset = await prisma.asset.create({
          data: {
            categoryId,
            subcategoryId: resolvedSubcategoryId,
            assetCode,
            assetTag,
            name,
            assetType,
            condition,
            brand,
            model: pick("model") ? String(pick("model")).trim() : undefined,
            serialNumber,
            description: pick("description") ? String(pick("description")).trim() : undefined,
            purchaseDate,
            quantity,
            invoiceNumber: pick("invoicenumber") ? String(pick("invoicenumber")).trim() : undefined,
            vendorId: resolvedVendorId,
            poNumber: pick("ponumber") ? String(pick("ponumber")).trim() : undefined,
            purchaseCost,
            depreciationFrequency,
            depreciationMethod,
            depreciationRate,
            currentBookValue,
            warrantyStartDate,
            warrantyEndDate,
            locationId: resolvedLocationId,
            status,
            isActive: true,
            isInsured,
          },
          include: ASSET_INCLUDE,
        });

        usedCodes.add(assetCode.toLowerCase());
        usedTags.add(assetTag.toLowerCase());
        if (serialNumber) usedSerials.add(serialNumber.toLowerCase());
        created.push(formatAsset(asset));
      } catch (err: any) {
        errors.push({
          row: rowNum,
          name,
          message: err?.message || "Failed to save asset",
        });
      }
    }

    if (created.length === 0 && errors.length > 0) {
      throw new AppError(
        statusCode.badRequest,
        `No assets imported. Row ${errors[0].row}: ${errors[0].message}`
      );
    }

    return {
      totalRows: rawRows.length,
      createdCount: created.length,
      failedCount: errors.length,
      created,
      errors,
    };
  } finally {
    cleanup();
  }
};
