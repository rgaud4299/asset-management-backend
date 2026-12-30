import { z } from "zod";

const joiningDateSchema = z
  .string()
  .trim()
  .refine(
    (val) => !Number.isNaN(Date.parse(val)),
    "Enter a valid joining date"
  );

export const createEmployeeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Employee name must be at least 2 characters")
    .max(100, "Employee name must be at most 100 characters"),
  designation: z
    .string()
    .trim()
    .min(2, "Designation must be at least 2 characters")
    .max(100, "Designation must be at most 100 characters")
    .optional(),
  joiningDate: joiningDateSchema.optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Mobile number must be exactly 10 digits")
    .optional(),
  email: z.string().trim().email("Enter a valid email address").optional(),
  departmentId: z.string().uuid("Invalid department ID").optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
  isActive: z.boolean().default(true),
});

export const updateEmployeeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Employee name must be at least 2 characters")
    .max(100, "Employee name must be at most 100 characters")
    .optional(),
  designation: z
    .string()
    .trim()
    .min(2, "Designation must be at least 2 characters")
    .max(100, "Designation must be at most 100 characters")
    .nullable()
    .optional(),
  joiningDate: joiningDateSchema.nullable().optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Mobile number must be exactly 10 digits")
    .nullable()
    .optional(),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .nullable()
    .optional(),
  departmentId: z.string().uuid("Invalid department ID").nullable().optional(),
  locationId: z.string().uuid("Invalid location ID").nullable().optional(),
  isActive: z.boolean().optional(),
});

export const toggleEmployeeStatusSchema = z.object({
  isActive: z.boolean(),
});

export const employeeIdParamSchema = z.object({
  id: z.string().uuid("Invalid employee ID"),
});

export const listEmployeesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  departmentId: z.string().uuid("Invalid department ID").optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type ToggleEmployeeStatusInput = z.infer<
  typeof toggleEmployeeStatusSchema
>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
