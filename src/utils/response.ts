import type { Response } from 'express';

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T
): Response<ApiSuccessResponse<T>> {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string
): Response<ApiErrorResponse> {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}
