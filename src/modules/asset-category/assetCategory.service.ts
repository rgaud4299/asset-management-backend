import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateCategoryInput,
  ListCategoriesQuery,
  ToggleCategoryStatusInput,
  UpdateCategoryInput,
} from "./assetCategory.validation";

export const createCategory = async (body: CreateCategoryInput) => {
  const existingName = await prisma.category.findUnique({
    where: { name: body.name },
  });
  if (existingName) {
    throw new AppError(statusCode.conflict, "Category name already exists");
  }

  if (body.code) {
    const existingCode = await prisma.category.findUnique({
      where: { code: body.code },
    });
    if (existingCode) {
      throw new AppError(statusCode.conflict, "Category code already exists");
    }
  }

  return prisma.category.create({
    data: {
      name: body.name,
      code: body.code,
      description: body.description,
      isActive: body.isActive ?? true,
    },
    include: {
      _count: { select: { subcategories: true } },
    },
  });
};

export const listCategories = async (query: ListCategoriesQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.isActive !== undefined) {
    where.isActive =
      typeof query.isActive === "boolean"
        ? query.isActive
        : String(query.isActive) === "true";
  }
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { code: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [categories, totalItems] = await Promise.all([
    prisma.category.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { subcategories: true } },
      },
    }),
    prisma.category.count({ where }),
  ]);

  return {
    categories,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
};

export const getCategoryById = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      subcategories: {
        orderBy: { createdAt: "desc" },
      },
      _count: { select: { subcategories: true } },
    },
  });

  if (!category) {
    throw new AppError(statusCode.notFound, "Category not found");
  }

  return category;
};

export const updateCategory = async (id: string, body: UpdateCategoryInput) => {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Category not found");
  }

  if (body.name && body.name !== existing.name) {
    const duplicateName = await prisma.category.findUnique({
      where: { name: body.name },
    });
    if (duplicateName) {
      throw new AppError(statusCode.conflict, "Category name already exists");
    }
  }

  if (body.code && body.code !== existing.code) {
    const duplicateCode = await prisma.category.findUnique({
      where: { code: body.code },
    });
    if (duplicateCode) {
      throw new AppError(statusCode.conflict, "Category code already exists");
    }
  }

  return prisma.category.update({
    where: { id },
    data: body,
    include: {
      _count: { select: { subcategories: true } },
    },
  });
};

export const toggleCategoryStatus = async (
  id: string,
  body: ToggleCategoryStatusInput
) => {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Category not found");
  }

  return prisma.category.update({
    where: { id },
    data: { isActive: body.isActive },
    include: {
      _count: { select: { subcategories: true } },
    },
  });
};

export const deleteCategory = async (id: string) => {
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { subcategories: true } } },
  });

  if (!existing) {
    throw new AppError(statusCode.notFound, "Category not found");
  }

  if (existing._count.subcategories > 0) {
    throw new AppError(
      statusCode.conflict,
      "Cannot delete category with existing subcategories"
    );
  }

  await prisma.category.delete({ where: { id } });
  return { deleted: true };
};
