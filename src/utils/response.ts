import { Response } from "express";

export interface Pagination {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

/**
 * Send a successful API response.
 */
export const apiResponseSuccess = (
  data: unknown,
  success: boolean,
  responseCode: number,
  message: string,
  pagination: Pagination | null = null,
  res: Response
): Response => {
  return res.status(responseCode).json({
    data,
    success,
    responseCode,
    message,
    pagination,
  });
};

/**
 * Send an error API response.
 */
export const apiResponseErr = (
  data: unknown,
  success: boolean,
  responseCode: number,
  errMessage: string,
  res: Response
): Response => {
  return res.status(responseCode).json({
    data,
    success,
    responseCode,
    errMessage: errMessage ?? "Something went wrong",
  });
};
