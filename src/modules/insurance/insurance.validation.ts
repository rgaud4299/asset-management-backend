import { z } from "zod";

const dateStringSchema = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date");

export const INSURANCE_POLICY_TYPES = [
  "ALL_RISK",
  "FIRE_THEFT",
  "ELECTRONIC_EQUIPMENT",
  "THIRD_PARTY",
  "COMPREHENSIVE",
  "OTHER",
] as const;

export const INSURANCE_STATUS_FILTERS = [
  "ACTIVE",
  "UPCOMING",
  "EXPIRING_SOON",
  "EXPIRED",
] as const;

export const createInsuranceSchema = z
  .object({
    insuranceCompany: z
      .string()
      .trim()
      .min(2, "Insurance company must be at least 2 characters")
      .max(150, "Insurance company must be at most 150 characters"),
    policyNumber: z
      .string()
      .trim()
      .min(1, "Policy number is required")
      .max(100, "Policy number must be at most 100 characters"),
    policyType: z.enum(INSURANCE_POLICY_TYPES).default("ALL_RISK"),
    sumInsured: z.coerce
      .number()
      .min(0, "Sum insured cannot be negative"),
    premium: z.coerce
      .number()
      .min(0, "Premium cannot be negative"),
    startDate: dateStringSchema,
    endDate: dateStringSchema,
    assetIds: z
      .array(z.string().uuid("Invalid asset ID"))
      .default([]),
    notes: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (new Date(data.endDate) < new Date(data.startDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Policy end date cannot be before start date",
      });
    }
  });

export const updateInsuranceSchema = z
  .object({
    insuranceCompany: z
      .string()
      .trim()
      .min(2, "Insurance company must be at least 2 characters")
      .max(150, "Insurance company must be at most 150 characters")
      .optional(),
    policyNumber: z
      .string()
      .trim()
      .min(1, "Policy number is required")
      .max(100, "Policy number must be at most 100 characters")
      .optional(),
    policyType: z.enum(INSURANCE_POLICY_TYPES).optional(),
    sumInsured: z.coerce
      .number()
      .min(0, "Sum insured cannot be negative")
      .optional(),
    premium: z.coerce
      .number()
      .min(0, "Premium cannot be negative")
      .optional(),
    startDate: dateStringSchema.optional(),
    endDate: dateStringSchema.optional(),
    assetIds: z.array(z.string().uuid("Invalid asset ID")).optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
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
        message: "Policy end date cannot be before start date",
      });
    }
  });

export const insuranceIdParamSchema = z.object({
  id: z.string().uuid("Invalid policy ID"),
});

export const listInsuranceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum(INSURANCE_STATUS_FILTERS).optional(),
  policyType: z.enum(INSURANCE_POLICY_TYPES).optional(),
});

export type CreateInsuranceInput = z.infer<typeof createInsuranceSchema>;
export type UpdateInsuranceInput = z.infer<typeof updateInsuranceSchema>;
export type ListInsuranceQuery = z.infer<typeof listInsuranceQuerySchema>;
