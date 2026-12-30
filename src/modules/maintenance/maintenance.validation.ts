import { z } from "zod";

const dateStringSchema = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date");

export const MAINTENANCE_TYPES = [
  "PREVENTIVE",
  "CORRECTIVE",
  "BREAKDOWN",
  "INSPECTION",
  "CALIBRATION",
  "OTHER",
] as const;

export const MAINTENANCE_PRIORITIES = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
] as const;

export const MAINTENANCE_STATUSES = [
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;

export const REPEAT_SCHEDULES = [
  "NEVER",
  "WEEKLY",
  "MONTHLY",
  "QUARTERLY",
  "HALF_YEARLY",
  "YEARLY",
] as const;

export const REMINDER_BEFORES = [
  "NONE",
  "SAME_DAY",
  "ONE_DAY_BEFORE",
  "THREE_DAYS_BEFORE",
  "ONE_WEEK_BEFORE",
] as const;

export const createMaintenanceSchema = z.object({
  assetId: z.string().uuid("Invalid asset ID"),
  type: z.enum(MAINTENANCE_TYPES).default("PREVENTIVE"),
  priority: z.enum(MAINTENANCE_PRIORITIES).default("MEDIUM"),
  title: z
    .string()
    .trim()
    .min(2, "Maintenance title must be at least 2 characters")
    .max(150, "Maintenance title must be at most 150 characters"),
  description: z.string().trim().max(1000).optional(),
  scheduledDate: dateStringSchema,
  repeatSchedule: z.enum(REPEAT_SCHEDULES).default("NEVER"),
  reminderBefore: z.enum(REMINDER_BEFORES).default("ONE_DAY_BEFORE"),
  technicianVendor: z.string().trim().max(150).optional(),
  vendorId: z.string().uuid("Invalid vendor ID").optional(),
  cost: z.coerce.number().min(0, "Cost cannot be negative").optional(),
  notes: z.string().trim().max(1000).optional(),
  status: z.enum(MAINTENANCE_STATUSES).default("SCHEDULED"),
});

export const updateMaintenanceSchema = z.object({
  assetId: z.string().uuid("Invalid asset ID").optional(),
  type: z.enum(MAINTENANCE_TYPES).optional(),
  priority: z.enum(MAINTENANCE_PRIORITIES).optional(),
  title: z
    .string()
    .trim()
    .min(2, "Maintenance title must be at least 2 characters")
    .max(150, "Maintenance title must be at most 150 characters")
    .optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  scheduledDate: dateStringSchema.optional(),
  repeatSchedule: z.enum(REPEAT_SCHEDULES).optional(),
  reminderBefore: z.enum(REMINDER_BEFORES).optional(),
  technicianVendor: z.string().trim().max(150).nullable().optional(),
  vendorId: z.string().uuid("Invalid vendor ID").nullable().optional(),
  cost: z.coerce.number().min(0, "Cost cannot be negative").nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(MAINTENANCE_STATUSES).optional(),
});

export const updateMaintenanceStatusSchema = z.object({
  status: z.enum(MAINTENANCE_STATUSES),
  cost: z.coerce.number().min(0, "Cost cannot be negative").optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const maintenanceIdParamSchema = z.object({
  id: z.string().uuid("Invalid maintenance ID"),
});

export const listMaintenancesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  tab: z.enum(["active", "history"]).optional(),
  status: z.enum(MAINTENANCE_STATUSES).optional(),
  type: z.enum(MAINTENANCE_TYPES).optional(),
  priority: z.enum(MAINTENANCE_PRIORITIES).optional(),
  assetId: z.string().uuid("Invalid asset ID").optional(),
});

export type CreateMaintenanceInput = z.infer<typeof createMaintenanceSchema>;
export type UpdateMaintenanceInput = z.infer<typeof updateMaintenanceSchema>;
export type UpdateMaintenanceStatusInput = z.infer<
  typeof updateMaintenanceStatusSchema
>;
export type ListMaintenancesQuery = z.infer<typeof listMaintenancesQuerySchema>;
