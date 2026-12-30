import { Request, Response } from "express";
import * as SubcategoryService from "./assetSubcategory.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const createSubcategory = catchAsync(
  async (req: Request, res: Response) => {
    const data = await SubcategoryService.createSubcategory(req.body);
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      "Subcategory created successfully",
      null,
      res
    );
  }
);

export const listSubcategories = catchAsync(
  async (req: Request, res: Response) => {
    const { subcategories, pagination } =
      await SubcategoryService.listSubcategories(req.query as any);
    return apiResponseSuccess(
      subcategories,
      true,
      statusCode.success,
      "Subcategories fetched successfully",
      pagination,
      res
    );
  }
);

export const getSubcategoryById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await SubcategoryService.getSubcategoryById(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Subcategory fetched successfully",
      null,
      res
    );
  }
);

export const updateSubcategory = catchAsync(
  async (req: Request, res: Response) => {
    const data = await SubcategoryService.updateSubcategory(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Subcategory updated successfully",
      null,
      res
    );
  }
);

export const toggleSubcategoryStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await SubcategoryService.toggleSubcategoryStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Subcategory status updated successfully",
      null,
      res
    );
  }
);

export const deleteSubcategory = catchAsync(
  async (req: Request, res: Response) => {
    const data = await SubcategoryService.deleteSubcategory(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Subcategory deleted successfully",
      null,
      res
    );
  }
);
