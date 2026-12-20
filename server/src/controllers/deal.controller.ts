import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as dealService from '../services/deal.service.js';
import { ApiError } from '../utils/ApiError.js';

// Public: Farmer submits rental request
export const createDeal = catchAsync(async (req: Request, res: Response) => {
  const deal = await dealService.createDeal(req.body);
  sendResponse(res, 201, deal, 'Rental deal request submitted successfully');
});

// Supplier: List incoming deals
export const getSupplierDeals = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const result = await dealService.getSupplierDeals(supplierId, {
    status: req.query.status as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 10,
  });

  sendResponse(res, 200, result.deals, undefined, result.pagination);
});

// Farmer/Customer checks their own deals
export const getFarmerDeals = catchAsync(async (req: Request, res: Response) => {
  // If authenticated as customer, strictly enforce viewing own transactions
  let phone = req.customer?.phone;
  if (req.customer) {
    if (req.query.phone && req.query.phone !== req.customer.phone) {
      throw new ApiError(403, 'Forbidden. Customers may only view their own transactions.');
    }
    phone = req.customer.phone;
  } else {
    phone = (req.query.phone as string) || (req.headers['x-farmer-phone'] as string);
  }

  if (!phone) {
    throw new ApiError(400, 'Farmer phone number is required to look up deals');
  }

  const page = req.query.page ? Number(req.query.page) : 1;
  const limit = req.query.limit ? Number(req.query.limit) : 10;

  const result = await dealService.getFarmerDeals(phone, page, limit);
  sendResponse(res, 200, result.deals, undefined, result.pagination);
});

// Get single deal detail with role isolation
export const getDealById = catchAsync(async (req: Request, res: Response) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id as string)) {
    throw new ApiError(400, 'Invalid Deal ID');
  }

  const deal = await dealService.getDealById(req.params.id as string);

  // Admin and Super-Admin can view all transactions
  if (req.admin) {
    return sendResponse(res, 200, deal);
  }

  // Supplier can only view their own transactions
  if (req.supplier) {
    const supplierIdStr = (deal.supplierId as any)?._id?.toString() || deal.supplierId?.toString();
    if (supplierIdStr !== req.supplier.id) {
      throw new ApiError(403, 'Forbidden. Suppliers may only view their own transactions.');
    }
    return sendResponse(res, 200, deal);
  }

  // Customer can only view their own transactions
  if (req.customer) {
    if (deal.farmerPhone !== req.customer.phone) {
      throw new ApiError(403, 'Forbidden. Customers may only view their own transactions.');
    }
    return sendResponse(res, 200, deal);
  }

  // Public/guest lookup strictly requires phone match
  const queryPhone = (req.query.phone as string) || (req.headers['x-farmer-phone'] as string);
  if (!queryPhone || queryPhone !== deal.farmerPhone) {
    throw new ApiError(403, 'Forbidden. Access restricted to transaction participants.');
  }

  sendResponse(res, 200, deal);
});

// Supplier: Confirm deal
export const confirmDeal = catchAsync(async (req: Request, res: Response) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id as string)) {
    throw new ApiError(400, 'Invalid Deal ID');
  }

  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const deal = await dealService.confirmDeal(req.params.id as string, supplierId, req.body.note);
  sendResponse(res, 200, deal, 'Rental deal confirmed');
});

// Supplier: Reject deal
export const rejectDeal = catchAsync(async (req: Request, res: Response) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id as string)) {
    throw new ApiError(400, 'Invalid Deal ID');
  }

  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const deal = await dealService.rejectDeal(
    req.params.id as string,
    supplierId,
    req.body.rejectionReason || req.body.note
  );
  sendResponse(res, 200, deal, 'Rental deal rejected');
});

// Supplier: Complete deal
export const completeDeal = catchAsync(async (req: Request, res: Response) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id as string)) {
    throw new ApiError(400, 'Invalid Deal ID');
  }

  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const deal = await dealService.completeDeal(
    req.params.id as string,
    supplierId,
    req.body.finalTotal,
    req.body.note
  );
  sendResponse(res, 200, deal, 'Rental marked as completed');
});

// Farmer/Customer cancels pending deal
export const cancelDeal = catchAsync(async (req: Request, res: Response) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id as string)) {
    throw new ApiError(400, 'Invalid Deal ID');
  }

  let phone = req.customer?.phone;
  if (req.customer) {
    if (req.body.phone && req.body.phone !== req.customer.phone) {
      throw new ApiError(403, 'Forbidden. Customers may only cancel their own transactions.');
    }
    phone = req.customer.phone;
  } else {
    phone = req.body.phone || (req.query.phone as string);
  }

  if (!phone) {
    throw new ApiError(400, 'Phone number required for deal cancellation');
  }

  const deal = await dealService.cancelDeal(req.params.id as string, phone, req.body.reason);
  sendResponse(res, 200, deal, 'Deal request cancelled');
});

// Admin: View all transactions
export const getAdminTransactions = catchAsync(async (req: Request, res: Response) => {
  const result = await dealService.getAdminTransactions({
    status: req.query.status as string,
    taluka: req.query.taluka as string,
    startDate: req.query.startDate as string,
    endDate: req.query.endDate as string,
    search: req.query.search as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 15,
  });

  res.status(200).json({
    success: true,
    data: result.transactions,
    pagination: result.pagination,
    summary: result.summary,
  });
});

// Admin: Export transactions to Excel
export const exportAdminTransactions = catchAsync(async (req: Request, res: Response) => {
  const excelBuffer = await dealService.exportTransactionsToExcel(req.query);

  const filename = `krushirent_transactions_${new Date().toISOString().split('T')[0]}.xlsx`;

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(excelBuffer);
});
