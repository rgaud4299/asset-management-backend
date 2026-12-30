import { Request, Response } from "express";
import * as LocationService from "./location.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const createLocation = catchAsync(async (req: Request, res: Response) => {
  const data = await LocationService.createLocation(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.create,
    "Location created successfully",
    null,
    res
  );
});

export const listLocations = catchAsync(async (req: Request, res: Response) => {
  const { locations, pagination } = await LocationService.listLocations(
    req.query as any
  );
  return apiResponseSuccess(
    locations,
    true,
    statusCode.success,
    "Locations fetched successfully",
    pagination,
    res
  );
});

export const getLocationById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await LocationService.getLocationById(String(req.params.id));
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Location fetched successfully",
      null,
      res
    );
  }
);

export const updateLocation = catchAsync(async (req: Request, res: Response) => {
  const data = await LocationService.updateLocation(
    String(req.params.id),
    req.body
  );
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Location updated successfully",
    null,
    res
  );
});

export const toggleLocationStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await LocationService.toggleLocationStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Location status updated successfully",
      null,
      res
    );
  }
);

export const deleteLocation = catchAsync(async (req: Request, res: Response) => {
  const data = await LocationService.deleteLocation(String(req.params.id));
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Location deleted successfully",
    null,
    res
  );
});
