import { z } from "zod";

export const createSubcategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Subcategory name must be at least 2 characters")
    .max(100, "Subcategory name must be at most 100 characters"),
  code: z
    .string()
    .trim()
    .min(1, "Subcategory code is required")
    .max(50, "Subcategory code must be at most 50 characters"),
  categoryId: z.string().uuid("Invalid parent category ID"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters")
    .optional(),
  isActive: z.boolean().default(true),
});

export const updateSubcategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Subcategory name must be at least 2 characters")
    .max(100, "Subcategory name must be at most 100 characters")
    .optional(),
  code: z
    .string()
    .trim()
    .min(1, "Subcategory code is required")
    .max(50, "Subcategory code must be at most 50 characters")
    .optional(),
  categoryId: z.string().uuid("Invalid parent category ID").optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters")
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
});

export const toggleSubcategoryStatusSchema = z.object({
  isActive: z.boolean(),
});

export const subcategoryIdParamSchema = z.object({
  id: z.string().uuid("Invalid subcategory ID"),
});

export const listSubcategoriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  categoryId: z.string().uuid("Invalid parent category ID").optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type CreateSubcategoryInput = z.infer<typeof createSubcategorySchema>;
export type UpdateSubcategoryInput = z.infer<typeof updateSubcategorySchema>;
export type ToggleSubcategoryStatusInput = z.infer<
  typeof toggleSubcategoryStatusSchema
>;
export type ListSubcategoriesQuery = z.infer<
  typeof listSubcategoriesQuerySchema
>;
