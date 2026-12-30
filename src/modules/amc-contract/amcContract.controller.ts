import { Request, Response } from "express";
import * as AmcService from "./amcContract.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const createAmcContract = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AmcService.createAmcContract(req.body);
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      "AMC/CAMC contract created successfully",
      null,
      res
    );
  }
);

export const listAmcContracts = catchAsync(
  async (req: Request, res: Response) => {
    const { contracts, pagination } = await AmcService.listAmcContracts(
      req.query as any
    );
    return apiResponseSuccess(
      contracts,
      true,
      statusCode.success,
      "AMC/CAMC contracts fetched successfully",
      pagination,
      res
    );
  }
);

export const getAmcContractById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AmcService.getAmcContractById(String(req.params.id));
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "AMC/CAMC contract fetched successfully",
      null,
      res
    );
  }
);

export const updateAmcContract = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AmcService.updateAmcContract(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "AMC/CAMC contract updated successfully",
      null,
      res
    );
  }
);

export const updateAmcStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AmcService.updateAmcStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Contract status updated successfully",
      null,
      res
    );
  }
);

export const uploadContractDocument = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AmcService.uploadContractDocument(
      String(req.params.id),
      req.file
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Contract document uploaded successfully",
      null,
      res
    );
  }
);

export const removeContractDocument = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AmcService.removeContractDocument(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Contract document removed successfully",
      null,
      res
    );
  }
);

export const deleteAmcContract = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AmcService.deleteAmcContract(String(req.params.id));
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "AMC/CAMC contract deleted successfully",
      null,
      res
    );
  }
);
