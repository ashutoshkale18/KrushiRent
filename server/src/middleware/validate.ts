import { z, ZodSchema } from 'zod';
import type { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/ApiResponse.js';

export const validate = (schema: ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const message = error.issues.map(err => `${err.path.join('.')}: ${err.message}`).join(', ');
        return sendError(res, 400, message, 'VALIDATION_ERROR', error.issues);
      }
      next(error);
    }
  };
};
