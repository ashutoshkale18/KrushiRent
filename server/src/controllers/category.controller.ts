import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as categoryService from '../services/category.service.js';

export const getCategories = catchAsync(async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  const categories = await categoryService.getAllCategories();
  sendResponse(res, 200, categories);
});

export const createCategory = catchAsync(async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.body);
  sendResponse(res, 201, category, 'Category created successfully');
});

export const updateCategory = catchAsync(async (req: Request, res: Response) => {
  const category = await categoryService.updateCategory((req.params.id as string), req.body);
  sendResponse(res, 200, category, 'Category updated successfully');
});

export const deleteCategory = catchAsync(async (req: Request, res: Response) => {
  await categoryService.deleteCategory((req.params.id as string));
  sendResponse(res, 200, null, 'Category deleted successfully');
});
