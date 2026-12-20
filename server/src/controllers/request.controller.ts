import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as requestService from '../services/request.service.js';

export const createRequest = catchAsync(async (req: Request, res: Response) => {
  const request = await requestService.createRequest(req.body, req.ip);
  sendResponse(res, 201, request, 'Equipment request submitted successfully');
});

export const getRequests = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  const { data, total } = await requestService.getAllRequests(page, limit);
  sendResponse(res, 200, data, undefined, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  });
});

export const updateRequest = catchAsync(async (req: Request, res: Response) => {
  const { status, adminNotes } = req.body;
  const request = await requestService.updateRequestStatus((req.params.id as string), status, adminNotes);
  sendResponse(res, 200, request, 'Equipment request updated successfully');
});
