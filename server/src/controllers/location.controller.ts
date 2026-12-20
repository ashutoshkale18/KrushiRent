import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as locationService from '../services/location.service.js';

export const getTalukas = catchAsync(async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  const talukas = await locationService.getAllTalukas();
  sendResponse(res, 200, talukas);
});

export const getVillages = catchAsync(async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  const villages = await locationService.getVillagesByTaluka(req.params.talukaId as string);
  sendResponse(res, 200, villages);
});

export const getLocations = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  
  const { data, total } = await locationService.getAllLocations(page, limit);
  sendResponse(res, 200, data, undefined, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  });
});
