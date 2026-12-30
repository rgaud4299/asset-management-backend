import { Request, Response } from "express";
import * as DepartmentService from "./department.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const createDepartment = catchAsync(
  async (req: Request, res: Response) => {
    const data = await DepartmentService.createDepartment(req.body);
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      "Department created successfully",
      null,
      res
    );
  }
);

export const listDepartments = catchAsync(
  async (req: Request, res: Response) => {
    const { departments, pagination } =
      await DepartmentService.listDepartments(req.query as any);
    return apiResponseSuccess(
      departments,
      true,
      statusCode.success,
      "Departments fetched successfully",
      pagination,
      res
    );
  }
);

export const getDepartmentById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await DepartmentService.getDepartmentById(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Department fetched successfully",
      null,
      res
    );
  }
);

export const updateDepartment = catchAsync(
  async (req: Request, res: Response) => {
    const data = await DepartmentService.updateDepartment(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Department updated successfully",
      null,
      res
    );
  }
);

export const toggleDepartmentStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await DepartmentService.toggleDepartmentStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Department status updated successfully",
      null,
      res
    );
  }
);

export const deleteDepartment = catchAsync(
  async (req: Request, res: Response) => {
    const data = await DepartmentService.deleteDepartment(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Department deleted successfully",
      null,
      res
    );
  }
);
