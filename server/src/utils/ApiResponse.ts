import type { Response } from 'express';
import type { ApiResponse, PaginationMeta } from '../types/index.js';

export const sendResponse = <T>(
  res: Response,
  statusCode: number,
  data: T,
  message?: string,
  pagination?: PaginationMeta
) => {
  const response: ApiResponse<T> = {
    success: statusCode >= 200 && statusCode < 300,
    data,
    message,
  };

  if (pagination) {
    response.pagination = pagination;
  }

  res.status(statusCode).json(response);
};

export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  code: string = 'ERROR',
  details?: unknown
) => {
  const response: ApiResponse<null> = {
    success: false,
    error: {
      code,
      message,
      details,
    },
  };

  res.status(statusCode).json(response);
};
