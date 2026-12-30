import { Request, Response } from "express";
import * as AssetService from "./asset.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const getNextAssetCodes = catchAsync(
  async (_req: Request, res: Response) => {
    const data = await AssetService.generateNextAssetCodes();
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Next asset codes generated",
      null,
      res
    );
  }
);

export const createAsset = catchAsync(async (req: Request, res: Response) => {
  const data = await AssetService.createAsset(req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.create,
    "Asset created successfully",
    null,
    res
  );
});

export const listAssets = catchAsync(async (req: Request, res: Response) => {
  const { assets, pagination } = await AssetService.listAssets(req.query as any);
  return apiResponseSuccess(
    assets,
    true,
    statusCode.success,
    "Assets fetched successfully",
    pagination,
    res
  );
});

export const getAssetById = catchAsync(async (req: Request, res: Response) => {
  const data = await AssetService.getAssetById(String(req.params.id));
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Asset fetched successfully",
    null,
    res
  );
});

export const updateAsset = catchAsync(async (req: Request, res: Response) => {
  const data = await AssetService.updateAsset(String(req.params.id), req.body);
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Asset updated successfully",
    null,
    res
  );
});

export const updateAssetStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AssetService.updateAssetStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Asset status updated successfully",
      null,
      res
    );
  }
);

export const uploadAssetPhoto = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AssetService.uploadAssetPhoto(
      String(req.params.id),
      req.file
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Asset photo uploaded successfully",
      null,
      res
    );
  }
);

export const uploadAssetInvoice = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AssetService.uploadAssetInvoice(
      String(req.params.id),
      req.file
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Asset invoice uploaded successfully",
      null,
      res
    );
  }
);

export const deleteAsset = catchAsync(async (req: Request, res: Response) => {
  const data = await AssetService.deleteAsset(String(req.params.id));
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Asset deleted successfully",
    null,
    res
  );
});

export const downloadBulkTemplate = catchAsync(
  async (_req: Request, res: Response) => {
    const csv = AssetService.getBulkAssetTemplateCsv();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Asset Bulk Upload.csv"'
    );
    return res.status(statusCode.success).send(csv);
  }
);

export const bulkUploadAssets = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AssetService.bulkUploadAssets(req.file, {
      categoryId: req.body?.categoryId,
      assetType: req.body?.assetType,
    });
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      `${data.createdCount} asset(s) imported successfully${
        data.failedCount ? `, ${data.failedCount} skipped` : ""
      }`,
      null,
      res
    );
  }
);
