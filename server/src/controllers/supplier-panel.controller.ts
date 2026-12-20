import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as supplierPanelService from '../services/supplier-panel.service.js';
import { ApiError } from '../utils/ApiError.js';

export const login = catchAsync(async (req: Request, res: Response) => {
  const { phone, password } = req.body;
  const result = await supplierPanelService.loginSupplier(phone, password);
  sendResponse(res, 200, result, 'Supplier login successful');
});

export const register = catchAsync(async (req: Request, res: Response) => {
  const result = await supplierPanelService.registerSupplier(req.body);
  sendResponse(res, 201, result, 'Supplier registered successfully');
});

export const getProfile = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const profile = await supplierPanelService.getSupplierProfile(supplierId);
  sendResponse(res, 200, profile);
});

export const updateProfile = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const profile = await supplierPanelService.updateSupplierProfile(supplierId, req.body);
  sendResponse(res, 200, profile, 'Profile updated successfully');
});

export const getEquipment = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const result = await supplierPanelService.getSupplierEquipment(supplierId, {
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 10,
    availability: req.query.availability as string,
  });

  sendResponse(res, 200, result.equipment, undefined, result.pagination);
});

export const createEquipment = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const equipment = await supplierPanelService.createSupplierEquipment(supplierId, req.body);
  sendResponse(res, 201, equipment, 'Equipment added successfully');
});

export const updateEquipment = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const equipment = await supplierPanelService.updateSupplierEquipment(
    supplierId,
    req.params.id as string,
    req.body
  );
  sendResponse(res, 200, equipment, 'Equipment updated successfully');
});

export const getSingleEquipment = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const equipment = await supplierPanelService.getSingleSupplierEquipment(
    supplierId,
    req.params.id as string
  );
  sendResponse(res, 200, equipment);
});

export const deleteEquipment = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const equipment = await supplierPanelService.deleteSupplierEquipment(
    supplierId,
    req.params.id as string
  );
  sendResponse(res, 200, equipment, 'Equipment deactivated successfully');
});

export const toggleAvailability = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const { availability } = req.body;
  if (!['available', 'busy', 'maintenance', 'seasonal'].includes(availability)) {
    throw new ApiError(400, 'Invalid availability status');
  }

  const equipment = await supplierPanelService.toggleEquipmentAvailability(
    supplierId,
    req.params.id as string,
    availability
  );
  sendResponse(res, 200, equipment, 'Availability updated');
});

export const updateBlockouts = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const { bookedDates } = req.body;
  if (!Array.isArray(bookedDates)) {
    throw new ApiError(400, 'bookedDates must be an array');
  }

  const equipment = await supplierPanelService.updateEquipmentBlockouts(
    supplierId,
    req.params.id as string,
    bookedDates
  );
  sendResponse(res, 200, equipment, 'Blockout dates saved');
});

export const getAnalytics = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const analytics = await supplierPanelService.getSupplierAnalytics(supplierId);
  sendResponse(res, 200, analytics);
});
