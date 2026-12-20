import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as userService from '../services/user.service.js';
import { ApiError } from '../utils/ApiError.js';

// Resolves user id from customer auth token or header
const getUserId = (req: Request) => {
  const userId = req.customer?.id || req.user?.id || (req.headers['x-user-id'] as string);
  if (!userId) {
     throw new ApiError(401, 'User identification missing (customer token or user ID required)');
  }
  return userId;
};

export const getFavorites = catchAsync(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const favorites = await userService.getFavorites(userId);
  sendResponse(res, 200, favorites);
});

export const addFavorite = catchAsync(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const { equipmentId } = req.params;
  const favorites = await userService.addFavorite(userId, equipmentId as string);
  sendResponse(res, 200, favorites, 'Favorite added');
});

export const removeFavorite = catchAsync(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const { equipmentId } = req.params;
  const favorites = await userService.removeFavorite(userId, equipmentId as string);
  sendResponse(res, 200, favorites, 'Favorite removed');
});
