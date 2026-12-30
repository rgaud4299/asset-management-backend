import { Request, Response } from "express";
import * as EmployeeService from "./employee.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const createEmployee = catchAsync(
  async (req: Request, res: Response) => {
    const data = await EmployeeService.createEmployee(req.body);
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      "Employee created successfully",
      null,
      res
    );
  }
);

export const listEmployees = catchAsync(async (req: Request, res: Response) => {
  const { employees, pagination } = await EmployeeService.listEmployees(
    req.query as any
  );
  return apiResponseSuccess(
    employees,
    true,
    statusCode.success,
    "Employees fetched successfully",
    pagination,
    res
  );
});

export const getEmployeeById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await EmployeeService.getEmployeeById(String(req.params.id));
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Employee fetched successfully",
      null,
      res
    );
  }
);

export const updateEmployee = catchAsync(
  async (req: Request, res: Response) => {
    const data = await EmployeeService.updateEmployee(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Employee updated successfully",
      null,
      res
    );
  }
);

export const toggleEmployeeStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await EmployeeService.toggleEmployeeStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Employee status updated successfully",
      null,
      res
    );
  }
);

export const deleteEmployee = catchAsync(
  async (req: Request, res: Response) => {
    const data = await EmployeeService.deleteEmployee(String(req.params.id));
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Employee deleted successfully",
      null,
      res
    );
  }
);
