import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as supplierService from '../services/supplier.service.js';

export const getSuppliers = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const search = req.query.search as string;

  const { data, total } = await supplierService.getAllSuppliers(page, limit, search);
  
  sendResponse(res, 200, data, undefined, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  });
});

export const getSupplier = catchAsync(async (req: Request, res: Response) => {
  const supplier = await supplierService.getSupplierById((req.params.id as string), false, true);
  sendResponse(res, 200, supplier);
});

export const createSupplier = catchAsync(async (req: Request, res: Response) => {
  const supplier = await supplierService.createSupplier(req.body);
  sendResponse(res, 201, supplier, 'Supplier created successfully');
});

export const updateSupplier = catchAsync(async (req: Request, res: Response) => {
  const supplier = await supplierService.updateSupplier((req.params.id as string), req.body);
  sendResponse(res, 200, supplier, 'Supplier updated successfully');
});

export const updateSupplierStatus = catchAsync(async (req: Request, res: Response) => {
  const status = req.body.status || req.body.verificationStatus;
  const active = req.body.active;
  const supplier = await supplierService.updateSupplierStatus(
    req.params.id as string,
    status,
    active
  );
  sendResponse(res, 200, supplier, `Supplier status updated to ${status}`);
});

export const deleteSupplier = catchAsync(async (req: Request, res: Response) => {
  await supplierService.deleteSupplier((req.params.id as string));
  sendResponse(res, 200, null, 'Supplier deleted successfully');
});
