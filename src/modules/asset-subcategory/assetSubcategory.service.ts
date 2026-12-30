import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateSubcategoryInput,
  ListSubcategoriesQuery,
  ToggleSubcategoryStatusInput,
  UpdateSubcategoryInput,
} from "./assetSubcategory.validation";

const SUBCATEGORY_INCLUDE = {
  category: {
    select: {
      id: true,
      name: true,
      code: true,
      isActive: true,
    },
  },
} as const;

export const createSubcategory = async (body: CreateSubcategoryInput) => {
  const parent = await prisma.category.findUnique({
    where: { id: body.categoryId },
  });
  if (!parent) {
    throw new AppError(statusCode.notFound, "Parent category not found");
  }

  const existingCode = await prisma.subcategory.findUnique({
    where: { code: body.code },
  });
  if (existingCode) {
    throw new AppError(statusCode.conflict, "Subcategory code already exists");
  }

  const existingName = await prisma.subcategory.findUnique({
    where: {
      categoryId_name: { categoryId: body.categoryId, name: body.name },
    },
  });
  if (existingName) {
    throw new AppError(
      statusCode.conflict,
      "Subcategory name already exists in this category"
    );
  }

  return prisma.subcategory.create({
    data: {
      name: body.name,
      code: body.code,
      categoryId: body.categoryId,
      description: body.description,
      isActive: body.isActive ?? true,
    },
    include: SUBCATEGORY_INCLUDE,
  });
};

export const listSubcategories = async (query: ListSubcategoriesQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.categoryId) where.categoryId = query.categoryId;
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

  const [subcategories, totalItems] = await Promise.all([
    prisma.subcategory.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: SUBCATEGORY_INCLUDE,
    }),
    prisma.subcategory.count({ where }),
  ]);

  return {
    subcategories,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
};

export const getSubcategoryById = async (id: string) => {
  const subcategory = await prisma.subcategory.findUnique({
    where: { id },
    include: SUBCATEGORY_INCLUDE,
  });

  if (!subcategory) {
    throw new AppError(statusCode.notFound, "Subcategory not found");
  }

  return subcategory;
};

export const updateSubcategory = async (
  id: string,
  body: UpdateSubcategoryInput
) => {
  const existing = await prisma.subcategory.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Subcategory not found");
  }

  const nextCategoryId = body.categoryId ?? existing.categoryId;
  const nextName = body.name ?? existing.name;

  if (body.categoryId && body.categoryId !== existing.categoryId) {
    const parent = await prisma.category.findUnique({
      where: { id: body.categoryId },
    });
    if (!parent) {
      throw new AppError(statusCode.notFound, "Parent category not found");
    }
  }

  if (body.code && body.code !== existing.code) {
    const duplicateCode = await prisma.subcategory.findUnique({
      where: { code: body.code },
    });
    if (duplicateCode) {
      throw new AppError(
        statusCode.conflict,
        "Subcategory code already exists"
      );
    }
  }

  if (nextCategoryId !== existing.categoryId || nextName !== existing.name) {
    const duplicateName = await prisma.subcategory.findUnique({
      where: {
        categoryId_name: { categoryId: nextCategoryId, name: nextName },
      },
    });
    if (duplicateName && duplicateName.id !== id) {
      throw new AppError(
        statusCode.conflict,
        "Subcategory name already exists in this category"
      );
    }
  }

  return prisma.subcategory.update({
    where: { id },
    data: body,
    include: SUBCATEGORY_INCLUDE,
  });
};

export const toggleSubcategoryStatus = async (
  id: string,
  body: ToggleSubcategoryStatusInput
) => {
  const existing = await prisma.subcategory.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Subcategory not found");
  }

  return prisma.subcategory.update({
    where: { id },
    data: { isActive: body.isActive },
    include: SUBCATEGORY_INCLUDE,
  });
};

export const deleteSubcategory = async (id: string) => {
  const existing = await prisma.subcategory.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Subcategory not found");
  }

  await prisma.subcategory.delete({ where: { id } });
  return { deleted: true };
};
