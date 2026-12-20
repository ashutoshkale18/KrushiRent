import type { ErrorRequestHandler } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { sendError } from '../utils/ApiResponse.js';
import { config } from '../config/index.js';
import mongoose from 'mongoose';
import { ZodError } from 'zod';

export const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    const statusCode =
      error.statusCode || (error instanceof mongoose.Error ? 400 : 500);
    const message = error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message, false, err.stack);
  }

  // Handle specific MongoDB errors
  if (err.name === 'CastError' && err instanceof mongoose.Error.CastError) {
    error = new ApiError(400, `Resource not found with id of ${err.value}`);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = new ApiError(400, message);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val: any) => val.message).join(', ');
    error = new ApiError(400, message);
  }
  
  // Zod Validation Error (if it leaks past our validation middleware)
  if (err instanceof ZodError) {
    const message = 'Validation Error';
    error = new ApiError(400, message);
  }

  // Multer File Upload Errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      error = new ApiError(400, 'File too large. Maximum allowed size exceeded.');
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      error = new ApiError(400, 'Unexpected field in upload.');
    } else {
      error = new ApiError(400, err.message || 'File upload error');
    }
  }

  const { statusCode, message } = error;
  
  const isProd = config.isProduction();

  // In production, do not send stack traces for non-operational errors
  if (isProd && !error.isOperational) {
     sendError(res, statusCode, 'Something went wrong!', 'INTERNAL_SERVER_ERROR');
  } else {
    // Send details in dev or if it's an operational error
    const details = isProd ? undefined : error.stack;
    sendError(res, statusCode, message, error.isOperational ? 'OPERATIONAL_ERROR' : 'ERROR', details);
  }
};
