import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateEmployeeInput,
  ListEmployeesQuery,
  ToggleEmployeeStatusInput,
  UpdateEmployeeInput,
} from "./employee.validation";

const EMPLOYEE_INCLUDE = {
  department: {
    select: { id: true, name: true, code: true, isActive: true },
  },
  location: {
    select: { id: true, name: true, code: true, isActive: true },
  },
} as const;

export const createEmployee = async (body: CreateEmployeeInput) => {
  if (body.email) {
    const existingEmail = await prisma.employee.findUnique({
      where: { email: body.email },
    });
    if (existingEmail) {
      throw new AppError(statusCode.conflict, "Employee email already exists");
    }
  }

  if (body.departmentId) {
    const dept = await prisma.department.findUnique({
      where: { id: body.departmentId },
    });
    if (!dept) {
      throw new AppError(statusCode.notFound, "Department not found");
    }
  }

  if (body.locationId) {
    const loc = await prisma.location.findUnique({
      where: { id: body.locationId },
    });
    if (!loc) {
      throw new AppError(statusCode.notFound, "Location not found");
    }
  }

  return prisma.employee.create({
    data: {
      name: body.name,
      designation: body.designation,
      joiningDate: body.joiningDate ? new Date(body.joiningDate) : undefined,
      phone: body.phone,
      email: body.email,
      departmentId: body.departmentId,
      locationId: body.locationId,
      isActive: body.isActive ?? true,
    },
    include: EMPLOYEE_INCLUDE,
  });
};

export const listEmployees = async (query: ListEmployeesQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.departmentId) where.departmentId = query.departmentId;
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
      { email: { contains: query.search, mode: "insensitive" } },
      { phone: { contains: query.search, mode: "insensitive" } },
      { designation: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [employees, totalItems] = await Promise.all([
    prisma.employee.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: EMPLOYEE_INCLUDE,
    }),
    prisma.employee.count({ where }),
  ]);

  return {
    employees,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
};

export const getEmployeeById = async (id: string) => {
  const employee = await prisma.employee.findUnique({
    where: { id },
    include: EMPLOYEE_INCLUDE,
  });
  if (!employee) {
    throw new AppError(statusCode.notFound, "Employee not found");
  }
  return employee;
};

export const updateEmployee = async (id: string, body: UpdateEmployeeInput) => {
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Employee not found");
  }

  if (body.email && body.email !== existing.email) {
    const dup = await prisma.employee.findUnique({
      where: { email: body.email },
    });
    if (dup) {
      throw new AppError(statusCode.conflict, "Employee email already exists");
    }
  }

  if (body.departmentId && body.departmentId !== existing.departmentId) {
    const dept = await prisma.department.findUnique({
      where: { id: body.departmentId },
    });
    if (!dept) {
      throw new AppError(statusCode.notFound, "Department not found");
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

  const data: any = { ...body };
  if (body.joiningDate !== undefined) {
    data.joiningDate = body.joiningDate ? new Date(body.joiningDate) : null;
  }

  return prisma.employee.update({
    where: { id },
    data,
    include: EMPLOYEE_INCLUDE,
  });
};

export const toggleEmployeeStatus = async (
  id: string,
  body: ToggleEmployeeStatusInput
) => {
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Employee not found");
  }

  return prisma.employee.update({
    where: { id },
    data: { isActive: body.isActive },
    include: EMPLOYEE_INCLUDE,
  });
};

export const deleteEmployee = async (id: string) => {
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Employee not found");
  }

  await prisma.employee.delete({ where: { id } });
  return { deleted: true };
};
