import { z } from "zod";

export const createDepartmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters")
    .max(100, "Department name must be at most 100 characters"),
  code: z
    .string()
    .trim()
    .min(1, "Department code is required")
    .max(50, "Department code must be at most 50 characters"),
  headName: z
    .string()
    .trim()
    .min(2, "Department head must be at least 2 characters")
    .max(100, "Department head must be at most 100 characters")
    .optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Phone number must be exactly 10 digits")
    .optional(),
  email: z.string().trim().email("Enter a valid email address").optional(),
  isActive: z.boolean().default(true),
});

export const updateDepartmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters")
    .max(100, "Department name must be at most 100 characters")
    .optional(),
  code: z
    .string()
    .trim()
    .min(1, "Department code is required")
    .max(50, "Department code must be at most 50 characters")
    .optional(),
  headName: z
    .string()
    .trim()
    .min(2, "Department head must be at least 2 characters")
    .max(100, "Department head must be at most 100 characters")
    .nullable()
    .optional(),
  locationId: z.string().uuid("Invalid location ID").nullable().optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Phone number must be exactly 10 digits")
    .nullable()
    .optional(),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
});

export const toggleDepartmentStatusSchema = z.object({
  isActive: z.boolean(),
});

export const departmentIdParamSchema = z.object({
  id: z.string().uuid("Invalid department ID"),
});

export const listDepartmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
export type ToggleDepartmentStatusInput = z.infer<
  typeof toggleDepartmentStatusSchema
>;
export type ListDepartmentsQuery = z.infer<typeof listDepartmentsQuerySchema>;
