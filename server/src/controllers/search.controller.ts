import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as searchService from '../services/search.service.js';

export const logSearch = catchAsync(async (req: Request, res: Response) => {
  await searchService.logSearch(req.body);
  sendResponse(res, 201, null, 'Search logged');
});

export const getAnalytics = catchAsync(async (req: Request, res: Response) => {
  const analytics = await searchService.getSearchAnalytics();
  sendResponse(res, 200, analytics);
});
