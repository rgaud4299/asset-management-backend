import { z } from "zod";

const dateStringSchema = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date");

export const REVIEW_TYPES = [
  "ROUTINE_REVIEW",
  "ANNUAL_AUDIT",
  "QUARTERLY_CHECK",
  "PHYSICAL_VERIFICATION",
  "COMPLIANCE_AUDIT",
  "CONDITION_ASSESSMENT",
  "OTHER",
] as const;

export const REVIEW_STATUSES = [
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;

export const AUDIT_OUTCOMES = [
  "PASSED",
  "NEEDS_MAINTENANCE",
  "DAMAGED",
  "MISSING",
] as const;

export const createReviewScheduleSchema = z
  .object({
    reviewCode: z
      .string()
      .trim()
      .min(2, "Review ID must be at least 2 characters")
      .max(50, "Review ID must be at most 50 characters")
      .optional(),
    title: z
      .string()
      .trim()
      .min(2, "Review title must be at least 2 characters")
      .max(150, "Review title must be at most 150 characters"),
    reviewType: z.enum(REVIEW_TYPES).default("ROUTINE_REVIEW"),
    status: z.enum(REVIEW_STATUSES).default("SCHEDULED"),

    categoryId: z.string().uuid("Invalid category ID"),
    subcategoryId: z.string().uuid("Invalid subcategory ID").optional(),
    assetId: z.string().uuid("Invalid asset ID"),

    locationId: z.string().uuid("Invalid location ID"),
    building: z.string().trim().max(150).optional(),
    floor: z.string().trim().max(150).optional(),
    room: z.string().trim().max(150).optional(),

    startDate: dateStringSchema,
    endDate: dateStringSchema,
    createdDate: dateStringSchema.optional(),

    createdByName: z.string().trim().max(150).optional(),
    reviewerId: z.string().uuid("Invalid reviewer ID").optional(),
    auditorName: z.string().trim().max(150).optional(),
    instructions: z.string().trim().max(1500).optional(),
  })
  .superRefine((data, ctx) => {
    if (new Date(data.endDate) < new Date(data.startDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Review end date cannot be before start date",
      });
    }
  });

export const updateReviewScheduleSchema = z
  .object({
    reviewCode: z
      .string()
      .trim()
      .min(2, "Review ID must be at least 2 characters")
      .max(50, "Review ID must be at most 50 characters")
      .optional(),
    title: z
      .string()
      .trim()
      .min(2, "Review title must be at least 2 characters")
      .max(150, "Review title must be at most 150 characters")
      .optional(),
    reviewType: z.enum(REVIEW_TYPES).optional(),
    status: z.enum(REVIEW_STATUSES).optional(),

    categoryId: z.string().uuid("Invalid category ID").optional(),
    subcategoryId: z
      .string()
      .uuid("Invalid subcategory ID")
      .nullable()
      .optional(),
    assetId: z.string().uuid("Invalid asset ID").optional(),

    locationId: z.string().uuid("Invalid location ID").optional(),
    building: z.string().trim().max(150).nullable().optional(),
    floor: z.string().trim().max(150).nullable().optional(),
    room: z.string().trim().max(150).nullable().optional(),

    startDate: dateStringSchema.optional(),
    endDate: dateStringSchema.optional(),
    createdDate: dateStringSchema.optional(),

    createdByName: z.string().trim().max(150).nullable().optional(),
    reviewerId: z.string().uuid("Invalid reviewer ID").nullable().optional(),
    auditorName: z.string().trim().max(150).nullable().optional(),
    instructions: z.string().trim().max(1500).nullable().optional(),
    auditOutcome: z.enum(AUDIT_OUTCOMES).nullable().optional(),
    findings: z.string().trim().max(1500).nullable().optional(),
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
        message: "Review end date cannot be before start date",
      });
    }
  });

export const updateReviewStatusSchema = z.object({
  status: z.enum(REVIEW_STATUSES),
  auditOutcome: z.enum(AUDIT_OUTCOMES).optional(),
  findings: z.string().trim().max(1500).optional(),
  auditorName: z.string().trim().max(150).optional(),
});

export const reviewIdParamSchema = z.object({
  id: z.string().uuid("Invalid review schedule ID"),
});

export const listReviewSchedulesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum(REVIEW_STATUSES).optional(),
  reviewType: z.enum(REVIEW_TYPES).optional(),
  categoryId: z.string().uuid("Invalid category ID").optional(),
  subcategoryId: z.string().uuid("Invalid subcategory ID").optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
  assetId: z.string().uuid("Invalid asset ID").optional(),
});

export type CreateReviewScheduleInput = z.infer<
  typeof createReviewScheduleSchema
>;
export type UpdateReviewScheduleInput = z.infer<
  typeof updateReviewScheduleSchema
>;
export type UpdateReviewStatusInput = z.infer<typeof updateReviewStatusSchema>;
export type ListReviewSchedulesQuery = z.infer<
  typeof listReviewSchedulesQuerySchema
>;
