import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as adminUserService from '../services/admin-user.service.js';
import { ApiError } from '../utils/ApiError.js';

export const listAdmins = catchAsync(async (req: Request, res: Response) => {
  const admins = await adminUserService.listAdmins();
  sendResponse(res, 200, admins);
});

export const createAdmin = catchAsync(async (req: Request, res: Response) => {
  const currentAdminId = req.admin?.id;
  const admin = await adminUserService.createAdmin(req.body, currentAdminId);
  sendResponse(res, 201, admin, 'Admin user created successfully');
});

export const updateAdmin = catchAsync(async (req: Request, res: Response) => {
  const currentAdminId = req.admin?.id;
  const admin = await adminUserService.updateAdmin(req.params.id as string, req.body, currentAdminId);
  sendResponse(res, 200, admin, 'Admin user updated successfully');
});

export const deactivateAdmin = catchAsync(async (req: Request, res: Response) => {
  const currentAdminId = req.admin?.id;
  if (!currentAdminId) {
    throw new ApiError(401, 'Unauthorized');
  }

  const admin = await adminUserService.deactivateAdmin(req.params.id as string, currentAdminId);
  sendResponse(res, 200, admin, 'Admin account deactivated successfully');
});

export const activateAdmin = catchAsync(async (req: Request, res: Response) => {
  const admin = await adminUserService.activateAdmin(req.params.id as string);
  sendResponse(res, 200, admin, 'Admin account activated successfully');
});

export const deleteAdmin = catchAsync(async (req: Request, res: Response) => {
  const currentAdminId = req.admin?.id;
  if (!currentAdminId) {
    throw new ApiError(401, 'Unauthorized');
  }

  const result = await adminUserService.deleteAdmin(req.params.id as string, currentAdminId);
  sendResponse(res, 200, result);
});
