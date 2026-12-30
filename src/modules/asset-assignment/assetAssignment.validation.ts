import { z } from "zod";

const dateStringSchema = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date");

export const ASSIGNMENT_CONDITIONS = [
  "GOOD_WORKING",
  "MINOR_WEAR",
  "NEEDS_REPAIR",
  "DAMAGED",
] as const;

export const ASSIGNMENT_STATUSES = ["ISSUED", "RETURNED"] as const;

export const assignmentItemSchema = z.object({
  assetId: z.string().uuid("Invalid asset ID"),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .default(1),
});

export const createAssignmentSchema = z
  .object({
    // Multi-asset assignment (preferred)
    items: z
      .array(assignmentItemSchema)
      .min(1, "Select at least one asset to assign")
      .optional(),
    // Single-asset assignment (backward compatible)
    assetId: z.string().uuid("Invalid asset ID").optional(),
    employeeId: z.string().uuid("Invalid employee ID"),
    departmentId: z.string().uuid("Invalid department ID").optional(),
    locationId: z.string().uuid("Invalid location ID").optional(),
    assignedByName: z.string().trim().max(100).optional(),
    quantity: z.coerce
      .number()
      .int("Quantity must be a whole number")
      .min(1, "Quantity must be at least 1")
      .default(1),
    assignedDate: dateStringSchema.optional(),
    dueDate: dateStringSchema.optional(),
    conditionAtAssignment: z.enum(ASSIGNMENT_CONDITIONS).default("GOOD_WORKING"),
    remarks: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    const hasItems = Array.isArray(data.items) && data.items.length > 0;
    if (!hasItems && !data.assetId) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "Select at least one asset to assign",
      });
    }
    if (hasItems) {
      const seen = new Set<string>();
      for (let i = 0; i < data.items!.length; i++) {
        const id = data.items![i].assetId;
        if (seen.has(id)) {
          ctx.addIssue({
            code: "custom",
            path: ["items", i, "assetId"],
            message: "Duplicate asset selected in assignment list",
          });
        }
        seen.add(id);
      }
    }
    if (
      data.assignedDate &&
      data.dueDate &&
      new Date(data.dueDate) < new Date(data.assignedDate)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "Due date cannot be before assigned date",
      });
    }
  });

export const returnAssignmentSchema = z.object({
  returnedAt: dateStringSchema.optional(),
  returnCondition: z.enum(ASSIGNMENT_CONDITIONS).default("GOOD_WORKING"),
  returnNote: z.string().trim().max(1000).optional(),
});

export const assignmentIdParamSchema = z.object({
  id: z.string().uuid("Invalid assignment ID"),
});

export const listAssignmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum(ASSIGNMENT_STATUSES).optional(),
  assetId: z.string().uuid("Invalid asset ID").optional(),
  employeeId: z.string().uuid("Invalid employee ID").optional(),
  departmentId: z.string().uuid("Invalid department ID").optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type ReturnAssignmentInput = z.infer<typeof returnAssignmentSchema>;
export type ListAssignmentsQuery = z.infer<typeof listAssignmentsQuerySchema>;
