import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateDepartmentInput,
  ListDepartmentsQuery,
  ToggleDepartmentStatusInput,
  UpdateDepartmentInput,
} from "./department.validation";

const DEPARTMENT_INCLUDE = {
  location: {
    select: { id: true, name: true, code: true, isActive: true },
  },
  _count: {
    select: { employees: true },
  },
} as const;

export const createDepartment = async (body: CreateDepartmentInput) => {
  const existingName = await prisma.department.findUnique({
    where: { name: body.name },
  });
  if (existingName) {
    throw new AppError(statusCode.conflict, "Department name already exists");
  }

  const existingCode = await prisma.department.findUnique({
    where: { code: body.code },
  });
  if (existingCode) {
    throw new AppError(statusCode.conflict, "Department code already exists");
  }

  if (body.locationId) {
    const loc = await prisma.location.findUnique({
      where: { id: body.locationId },
    });
    if (!loc) {
      throw new AppError(statusCode.notFound, "Location not found");
    }
  }

  return prisma.department.create({
    data: {
      name: body.name,
      code: body.code,
      headName: body.headName,
      locationId: body.locationId,
      phone: body.phone,
      email: body.email,
      isActive: body.isActive ?? true,
    },
    include: DEPARTMENT_INCLUDE,
  });
};

export const listDepartments = async (query: ListDepartmentsQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.locationId) where.locationId = query.locationId;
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
      { headName: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [departments, totalItems] = await Promise.all([
    prisma.department.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: DEPARTMENT_INCLUDE,
    }),
    prisma.department.count({ where }),
  ]);

  return {
    departments,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
};

export const getDepartmentById = async (id: string) => {
  const department = await prisma.department.findUnique({
    where: { id },
    include: {
      ...DEPARTMENT_INCLUDE,
      employees: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          designation: true,
          phone: true,
          email: true,
          isActive: true,
        },
      },
    },
  });

  if (!department) {
    throw new AppError(statusCode.notFound, "Department not found");
  }

  return department;
};

export const updateDepartment = async (
  id: string,
  body: UpdateDepartmentInput
) => {
  const existing = await prisma.department.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Department not found");
  }

  if (body.name && body.name !== existing.name) {
    const dup = await prisma.department.findUnique({
      where: { name: body.name },
    });
    if (dup) {
      throw new AppError(statusCode.conflict, "Department name already exists");
    }
  }

  if (body.code && body.code !== existing.code) {
    const dup = await prisma.department.findUnique({
      where: { code: body.code },
    });
    if (dup) {
      throw new AppError(statusCode.conflict, "Department code already exists");
    }
  }

  if (body.locationId && body.locationId !== existing.locationId) {
    const loc = await prisma.location.findUnique({
      where: { id: body.locationId },
    });
    if (!loc) {
      throw new AppError(statusCode.notFound, "Location not found");
    }
  }

  return prisma.department.update({
    where: { id },
    data: body,
    include: DEPARTMENT_INCLUDE,
  });
};

export const toggleDepartmentStatus = async (
  id: string,
  body: ToggleDepartmentStatusInput
) => {
  const existing = await prisma.department.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Department not found");
  }

  return prisma.department.update({
    where: { id },
    data: { isActive: body.isActive },
    include: DEPARTMENT_INCLUDE,
  });
};

export const deleteDepartment = async (id: string) => {
  const existing = await prisma.department.findUnique({
    where: { id },
    include: { _count: { select: { employees: true } } },
  });

  if (!existing) {
    throw new AppError(statusCode.notFound, "Department not found");
  }

  if (existing._count.employees > 0) {
    throw new AppError(
      statusCode.conflict,
      "Cannot delete department with existing employees"
    );
  }

  await prisma.department.delete({ where: { id } });
  return { deleted: true };
};
