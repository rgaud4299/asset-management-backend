import { Request, Response } from "express";
import * as CategoryService from "./assetCategory.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const createCategory = catchAsync(async (req: Request, res: Response) => {
  const data = await CategoryService.createCategory(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.create,
    "Category created successfully",
    null,
    res
  );
});

export const listCategories = catchAsync(async (req: Request, res: Response) => {
  const { categories, pagination } = await CategoryService.listCategories(
    req.query as any
  );
  return apiResponseSuccess(
    categories,
    true,
    statusCode.success,
    "Categories fetched successfully",
    pagination,
    res
  );
});

export const getCategoryById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await CategoryService.getCategoryById(String(req.params.id));
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Category fetched successfully",
      null,
      res
    );
  }
);

export const updateCategory = catchAsync(async (req: Request, res: Response) => {
  const data = await CategoryService.updateCategory(
    String(req.params.id),
    req.body
  );
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Category updated successfully",
    null,
    res
  );
});

export const toggleCategoryStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await CategoryService.toggleCategoryStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Category status updated successfully",
      null,
      res
    );
  }
);

export const deleteCategory = catchAsync(async (req: Request, res: Response) => {
  const data = await CategoryService.deleteCategory(String(req.params.id));
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Category deleted successfully",
    null,
    res
  );
});
