import { Request, Response } from "express";
import * as VendorService from "./vendor.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const getNextVendorCode = catchAsync(
  async (_req: Request, res: Response) => {
    const code = await VendorService.generateNextVendorCode();
    return apiResponseSuccess(
      { code },
      true,
      statusCode.success,
      "Next vendor code generated",
      null,
      res
    );
  }
);

export const createVendor = catchAsync(async (req: Request, res: Response) => {
  const data = await VendorService.createVendor(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.create,
    "Vendor created successfully",
    null,
    res
  );
});

export const listVendors = catchAsync(async (req: Request, res: Response) => {
  const { vendors, pagination } = await VendorService.listVendors(
    req.query as any
  );
  return apiResponseSuccess(
    vendors,
    true,
    statusCode.success,
    "Vendors fetched successfully",
    pagination,
    res
  );
});

export const getVendorById = catchAsync(async (req: Request, res: Response) => {
  const data = await VendorService.getVendorById(String(req.params.id));
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Vendor fetched successfully",
    null,
    res
  );
});

export const updateVendor = catchAsync(async (req: Request, res: Response) => {
  const data = await VendorService.updateVendor(String(req.params.id), req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Vendor updated successfully",
    null,
    res
  );
});

export const toggleVendorStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await VendorService.toggleVendorStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Vendor status updated successfully",
      null,
      res
    );
  }
);

export const deleteVendor = catchAsync(async (req: Request, res: Response) => {
  const data = await VendorService.deleteVendor(String(req.params.id));
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Vendor deleted successfully",
    null,
    res
  );
});
