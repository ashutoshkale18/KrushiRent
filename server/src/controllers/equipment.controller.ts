import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as equipmentService from '../services/equipment.service.js';

export const getEquipment = catchAsync(async (req: Request, res: Response) => {
  const result = await equipmentService.searchEquipment(req.query);
  sendResponse(res, 200, result.data, undefined, {
    page: result.page,
    limit: result.limit,
    total: result.total,
    totalPages: Math.ceil(result.total / result.limit),
    withinRadiusCount: result.withinRadiusCount,
    radius: result.radius,
    hasLocation: result.hasLocation,
    isExtendedRadius: result.isExtendedRadius,
  });
});

export const getEquipmentById = catchAsync(async (req: Request, res: Response) => {
  const equipment = await equipmentService.getEquipmentById((req.params.id as string));
  sendResponse(res, 200, equipment);
});

export const getAdminEquipment = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const search = req.query.search as string;

  const { data, total } = await equipmentService.getAllEquipment(page, limit, search);
  sendResponse(res, 200, data, undefined, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

export const createEquipment = catchAsync(async (req: Request, res: Response) => {
  const equipment = await equipmentService.createEquipment(req.body);
  sendResponse(res, 201, equipment, 'Equipment created successfully');
});

export const updateEquipment = catchAsync(async (req: Request, res: Response) => {
  const equipment = await equipmentService.updateEquipment((req.params.id as string), req.body);
  sendResponse(res, 200, equipment, 'Equipment updated successfully');
});

export const deleteEquipment = catchAsync(async (req: Request, res: Response) => {
  await equipmentService.deleteEquipment((req.params.id as string));
  sendResponse(res, 200, null, 'Equipment deleted successfully');
});
