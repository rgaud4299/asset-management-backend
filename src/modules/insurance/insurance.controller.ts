import { Request, Response } from "express";
import * as InsuranceService from "./insurance.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const getInsuranceSummary = catchAsync(
  async (_req: Request, res: Response) => {
    const data = await InsuranceService.getInsuranceSummary();
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Insurance summary fetched successfully",
      null,
      res
    );
  }
);

export const createPolicy = catchAsync(async (req: Request, res: Response) => {
  const data = await InsuranceService.createPolicy(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.create,
    "Insurance policy created successfully",
    null,
    res
  );
});

export const listPolicies = catchAsync(async (req: Request, res: Response) => {
  const { policies, summary, pagination } = await InsuranceService.listPolicies(
    req.query as any
  );
  return res.status(statusCode.success).json({
    data: policies,
    summary,
    success: true,
    responseCode: statusCode.success,
    message: "Insurance policies fetched successfully",
    pagination,
  });
});

export const getPolicyById = catchAsync(async (req: Request, res: Response) => {
  const data = await InsuranceService.getPolicyById(String(req.params.id));
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Insurance policy fetched successfully",
    null,
    res
  );
});

export const updatePolicy = catchAsync(async (req: Request, res: Response) => {
  const data = await InsuranceService.updatePolicy(
    String(req.params.id),
    req.body
  );
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Insurance policy updated successfully",
    null,
    res
  );
});

export const uploadPolicyDocument = catchAsync(
  async (req: Request, res: Response) => {
    const data = await InsuranceService.uploadPolicyDocument(
      String(req.params.id),
      req.file
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Policy document uploaded successfully",
      null,
      res
    );
  }
);

export const removePolicyDocument = catchAsync(
  async (req: Request, res: Response) => {
    const data = await InsuranceService.removePolicyDocument(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Policy document removed successfully",
      null,
      res
    );
  }
);

export const deletePolicy = catchAsync(async (req: Request, res: Response) => {
  const data = await InsuranceService.deletePolicy(String(req.params.id));
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Insurance policy deleted successfully",
    null,
    res
  );
});
