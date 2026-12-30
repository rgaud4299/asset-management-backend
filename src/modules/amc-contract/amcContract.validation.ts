import { z } from "zod";

const dateStringSchema = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date");

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const AMC_TYPES = ["AMC", "CAMC"] as const;
export const AMC_STATUSES = ["ACTIVE", "DRAFT", "EXPIRED", "RENEWED"] as const;
export const SERVICE_FREQUENCIES = [
  "MONTHLY",
  "QUARTERLY",
  "HALF_YEARLY",
  "YEARLY",
] as const;
export const PAYMENT_FREQUENCIES = [
  "ONE_TIME",
  "MONTHLY",
  "QUARTERLY",
  "HALF_YEARLY",
  "YEARLY",
] as const;
export const COVERAGE_SCOPES = [
  "LABOUR",
  "SPARE_PARTS",
  "SERVICING",
  "REPAIRS",
] as const;

export const createAmcContractSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Contract title must be at least 2 characters")
      .max(150, "Contract title must be at most 150 characters"),
    contractNumber: z
      .string()
      .trim()
      .min(1, "Contract number is required")
      .max(50, "Contract number must be at most 50 characters"),
    creationDate: dateStringSchema.optional(),
    contractType: z.enum(AMC_TYPES).default("AMC"),
    status: z.enum(AMC_STATUSES).default("ACTIVE"),

    vendorId: z.string().uuid("Invalid vendor ID").optional(),
    vendorName: z.string().trim().max(150).optional(),
    contactPerson: z.string().trim().max(100).optional(),
    contactPhone: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Contact number must be exactly 10 digits")
      .optional(),
    vendorAddress: z.string().trim().max(500).optional(),
    gstNumber: z
      .string()
      .trim()
      .toUpperCase()
      .regex(GST_REGEX, "Enter a valid 15-character GSTIN")
      .optional(),

    startDate: dateStringSchema,
    endDate: dateStringSchema,
    numberOfVisits: z.coerce
      .number()
      .int("Number of visits must be a whole number")
      .min(1, "Number of visits must be at least 1")
      .optional(),
    serviceFrequency: z.enum(SERVICE_FREQUENCIES).default("QUARTERLY"),

    amount: z.coerce.number().min(0, "Amount cannot be negative").optional(),
    paymentFrequency: z.enum(PAYMENT_FREQUENCIES).default("QUARTERLY"),
    paymentTerms: z.string().trim().max(500).optional(),

    assetIds: z.array(z.string().uuid("Invalid asset ID")).default([]),
    coverageScope: z.array(z.enum(COVERAGE_SCOPES)).default([]),
    remarks: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (new Date(data.endDate) < new Date(data.startDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Contract end date cannot be before start date",
      });
    }
  });

export const updateAmcContractSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Contract title must be at least 2 characters")
      .max(150, "Contract title must be at most 150 characters")
      .optional(),
    contractNumber: z
      .string()
      .trim()
      .min(1, "Contract number is required")
      .max(50, "Contract number must be at most 50 characters")
      .optional(),
    creationDate: dateStringSchema.optional(),
    contractType: z.enum(AMC_TYPES).optional(),
    status: z.enum(AMC_STATUSES).optional(),

    vendorId: z.string().uuid("Invalid vendor ID").nullable().optional(),
    vendorName: z.string().trim().max(150).nullable().optional(),
    contactPerson: z.string().trim().max(100).nullable().optional(),
    contactPhone: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Contact number must be exactly 10 digits")
      .nullable()
      .optional(),
    vendorAddress: z.string().trim().max(500).nullable().optional(),
    gstNumber: z
      .string()
      .trim()
      .toUpperCase()
      .regex(GST_REGEX, "Enter a valid 15-character GSTIN")
      .nullable()
      .optional(),

    startDate: dateStringSchema.optional(),
    endDate: dateStringSchema.optional(),
    numberOfVisits: z.coerce
      .number()
      .int("Number of visits must be a whole number")
      .min(1, "Number of visits must be at least 1")
      .nullable()
      .optional(),
    serviceFrequency: z.enum(SERVICE_FREQUENCIES).optional(),

    amount: z.coerce
      .number()
      .min(0, "Amount cannot be negative")
      .nullable()
      .optional(),
    paymentFrequency: z.enum(PAYMENT_FREQUENCIES).optional(),
    paymentTerms: z.string().trim().max(500).nullable().optional(),

    assetIds: z.array(z.string().uuid("Invalid asset ID")).optional(),
    coverageScope: z.array(z.enum(COVERAGE_SCOPES)).optional(),
    remarks: z.string().trim().max(1000).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.startDate &&
      data.endDate &&
      new Date(data.endDate) < new Date(data.startDate)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Contract end date cannot be before start date",
      });
    }
  });

export const updateAmcStatusSchema = z.object({
  status: z.enum(AMC_STATUSES),
});

export const amcIdParamSchema = z.object({
  id: z.string().uuid("Invalid contract ID"),
});

export const listAmcContractsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum(AMC_STATUSES).optional(),
  contractType: z.enum(AMC_TYPES).optional(),
  vendorId: z.string().uuid("Invalid vendor ID").optional(),
});

export type CreateAmcContractInput = z.infer<typeof createAmcContractSchema>;
export type UpdateAmcContractInput = z.infer<typeof updateAmcContractSchema>;
export type UpdateAmcStatusInput = z.infer<typeof updateAmcStatusSchema>;
export type ListAmcContractsQuery = z.infer<typeof listAmcContractsQuerySchema>;
