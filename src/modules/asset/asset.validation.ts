import { z } from "zod";

const dateStringSchema = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date");

export const ASSET_TYPES = ["PHYSICAL", "DIGITAL"] as const;
export const ASSET_CONDITIONS = [
  "GOOD",
  "OPERATIONAL",
  "EXCELLENT",
  "POOR",
  "OLD_BUT_FUNCTIONAL",
  "NON_FUNCTIONAL",
] as const;
export const ASSET_STATUSES = [
  "AVAILABLE",
  "ASSIGNED",
  "UNDER_MAINTENANCE",
  "DAMAGED",
  "LOST",
  "STOLEN",
  "RETIRED",
  "DISPOSED",
] as const;
export const DEPRECIATION_FREQUENCIES = [
  "YEARLY",
  "MONTHLY",
  "QUARTERLY",
] as const;
export const DEPRECIATION_METHODS = [
  "STRAIGHT_LINE",
  "WRITTEN_DOWN_VALUE",
] as const;

export const createAssetSchema = z
  .object({
    categoryId: z.string().uuid("Invalid category ID"),
    subcategoryId: z.string().uuid("Invalid subcategory ID").optional(),
    assetCode: z
      .string()
      .trim()
      .min(2, "Asset ID must be at least 2 characters")
      .max(50, "Asset ID must be at most 50 characters")
      .optional(),
    assetTag: z
      .string()
      .trim()
      .min(2, "Asset tag must be at least 2 characters")
      .max(50, "Asset tag must be at most 50 characters")
      .optional(),
    name: z
      .string()
      .trim()
      .min(2, "Asset name must be at least 2 characters")
      .max(150, "Asset name must be at most 150 characters"),
    assetType: z.enum(ASSET_TYPES).default("PHYSICAL"),
    condition: z.enum(ASSET_CONDITIONS).default("GOOD"),
    brand: z.string().trim().max(100).optional(),
    model: z.string().trim().max(100).optional(),
    serialNumber: z.string().trim().max(100).optional(),
    description: z.string().trim().max(1000).optional(),

    purchaseDate: dateStringSchema.optional(),
    quantity: z.coerce
      .number()
      .int("Quantity must be a whole number")
      .min(1, "Quantity must be at least 1")
      .default(1),
    invoiceNumber: z.string().trim().max(100).optional(),
    vendorId: z.string().uuid("Invalid vendor ID").optional(),
    poNumber: z.string().trim().max(100).optional(),
    purchaseCost: z.coerce
      .number()
      .min(0, "Purchase cost cannot be negative")
      .optional(),

    depreciationFrequency: z.enum(DEPRECIATION_FREQUENCIES).default("YEARLY"),
    depreciationMethod: z.enum(DEPRECIATION_METHODS).default("STRAIGHT_LINE"),
    depreciationRate: z.coerce
      .number()
      .min(0, "Depreciation rate cannot be negative")
      .max(100, "Depreciation rate cannot exceed 100%")
      .optional(),

    warrantyStartDate: dateStringSchema.optional(),
    warrantyEndDate: dateStringSchema.optional(),

    locationId: z.string().uuid("Invalid location ID"),

    status: z.enum(ASSET_STATUSES).default("AVAILABLE"),
    isActive: z.boolean().default(true),
    isInsured: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (
      data.warrantyStartDate &&
      data.warrantyEndDate &&
      new Date(data.warrantyEndDate) < new Date(data.warrantyStartDate)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["warrantyEndDate"],
        message: "Warranty end date cannot be before warranty start date",
      });
    }
  });

export const updateAssetSchema = z
  .object({
    categoryId: z.string().uuid("Invalid category ID").optional(),
    subcategoryId: z
      .string()
      .uuid("Invalid subcategory ID")
      .nullable()
      .optional(),
    assetCode: z
      .string()
      .trim()
      .min(2, "Asset ID must be at least 2 characters")
      .max(50, "Asset ID must be at most 50 characters")
      .optional(),
    assetTag: z
      .string()
      .trim()
      .min(2, "Asset tag must be at least 2 characters")
      .max(50, "Asset tag must be at most 50 characters")
      .optional(),
    name: z
      .string()
      .trim()
      .min(2, "Asset name must be at least 2 characters")
      .max(150, "Asset name must be at most 150 characters")
      .optional(),
    assetType: z.enum(ASSET_TYPES).optional(),
    condition: z.enum(ASSET_CONDITIONS).optional(),
    brand: z.string().trim().max(100).nullable().optional(),
    model: z.string().trim().max(100).nullable().optional(),
    serialNumber: z.string().trim().max(100).nullable().optional(),
    description: z.string().trim().max(1000).nullable().optional(),

    purchaseDate: dateStringSchema.nullable().optional(),
    quantity: z.coerce
      .number()
      .int("Quantity must be a whole number")
      .min(1, "Quantity must be at least 1")
      .optional(),
    invoiceNumber: z.string().trim().max(100).nullable().optional(),
    vendorId: z.string().uuid("Invalid vendor ID").nullable().optional(),
    poNumber: z.string().trim().max(100).nullable().optional(),
    purchaseCost: z.coerce
      .number()
      .min(0, "Purchase cost cannot be negative")
      .nullable()
      .optional(),

    depreciationFrequency: z.enum(DEPRECIATION_FREQUENCIES).optional(),
    depreciationMethod: z.enum(DEPRECIATION_METHODS).optional(),
    depreciationRate: z.coerce
      .number()
      .min(0, "Depreciation rate cannot be negative")
      .max(100, "Depreciation rate cannot exceed 100%")
      .nullable()
      .optional(),

    warrantyStartDate: dateStringSchema.nullable().optional(),
    warrantyEndDate: dateStringSchema.nullable().optional(),

    locationId: z.string().uuid("Invalid location ID").optional(),

    status: z.enum(ASSET_STATUSES).optional(),
    isActive: z.boolean().optional(),
    isInsured: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.warrantyStartDate &&
      data.warrantyEndDate &&
      new Date(data.warrantyEndDate) < new Date(data.warrantyStartDate)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["warrantyEndDate"],
        message: "Warranty end date cannot be before warranty start date",
      });
    }
  });

export const updateAssetStatusSchema = z.object({
  status: z.enum(ASSET_STATUSES),
});

export const assetIdParamSchema = z.object({
  id: z.string().uuid("Invalid asset ID"),
});

export const listAssetsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum(ASSET_STATUSES).optional(),
  categoryId: z.string().uuid("Invalid category ID").optional(),
  subcategoryId: z.string().uuid("Invalid subcategory ID").optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
  vendorId: z.string().uuid("Invalid vendor ID").optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type CreateAssetInput = z.infer<typeof createAssetSchema>;
export type UpdateAssetInput = z.infer<typeof updateAssetSchema>;
export type UpdateAssetStatusInput = z.infer<typeof updateAssetStatusSchema>;
export type ListAssetsQuery = z.infer<typeof listAssetsQuerySchema>;
