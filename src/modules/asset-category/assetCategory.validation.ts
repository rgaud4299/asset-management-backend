import { z } from "zod";

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(100, "Category name must be at most 100 characters"),
  code: z
    .string()
    .trim()
    .min(1, "Category code cannot be empty")
    .max(50, "Category code must be at most 50 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters")
    .optional(),
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(100, "Category name must be at most 100 characters")
    .optional(),
  code: z
    .string()
    .trim()
    .min(1, "Category code cannot be empty")
    .max(50, "Category code must be at most 50 characters")
    .nullable()
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters")
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
});

export const toggleCategoryStatusSchema = z.object({
  isActive: z.boolean(),
});

export const categoryIdParamSchema = z.object({
  id: z.string().uuid("Invalid category ID"),
});

export const listCategoriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ToggleCategoryStatusInput = z.infer<typeof toggleCategoryStatusSchema>;
export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;
