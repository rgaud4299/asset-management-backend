import { z } from "zod";
import {
  AUDIT_OUTCOMES,
  REVIEW_STATUSES,
  REVIEW_TYPES,
} from "../review-schedule/reviewSchedule.validation";

const dateStringSchema = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date");

const ASSET_STATUSES = [
  "AVAILABLE",
  "ASSIGNED",
  "UNDER_MAINTENANCE",
  "DAMAGED",
  "LOST",
  "STOLEN",
  "RETIRED",
  "DISPOSED",
] as const;

export const assetAssignedReportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  view: z.enum(["all", "by-employee"]).default("all"),
  status: z.enum(["ALL", "ISSUED", "OVERDUE", "RETURNED"]).default("ALL"),
  search: z.string().trim().optional(),
  employeeId: z.string().uuid("Invalid employee ID").optional(),
  departmentId: z.string().uuid("Invalid department ID").optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
});

export const locationWiseReportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().optional(),
  status: z.enum(ASSET_STATUSES).optional(),
  categoryId: z.string().uuid("Invalid category ID").optional(),
});

export const reviewAuditReportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum(REVIEW_STATUSES).optional(),
  reviewType: z.enum(REVIEW_TYPES).optional(),
  auditOutcome: z.enum(AUDIT_OUTCOMES).optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
  categoryId: z.string().uuid("Invalid category ID").optional(),
  startDate: dateStringSchema.optional(),
  endDate: dateStringSchema.optional(),
});

export type AssetAssignedReportQuery = z.infer<
  typeof assetAssignedReportQuerySchema
>;
export type LocationWiseReportQuery = z.infer<
  typeof locationWiseReportQuerySchema
>;
export type ReviewAuditReportQuery = z.infer<
  typeof reviewAuditReportQuerySchema
>;
