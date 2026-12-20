import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import * as transactionService from '../services/transaction.service.js';

/**
 * Customer / Farmer creates a new transaction
 */
export const createTransaction = catchAsync(async (req: Request, res: Response) => {
  const transaction = await transactionService.createTransaction(
    req.body,
    req.customer || (req.user as any)
  );
  sendResponse(res, 201, transaction, 'Rental transaction created successfully');
});

/**
 * Farmer views their own transactions
 */
export const getMyTransactions = catchAsync(async (req: Request, res: Response) => {
  let farmerId: string | undefined = req.customer?.id;
  let phone: string | undefined = req.customer?.phone;

  if (req.customer) {
    if (req.query.phone && req.query.phone !== req.customer.phone) {
      throw new ApiError(403, 'Forbidden. Customers may only view their own transactions.');
    }
    phone = req.customer.phone;
  } else {
    phone = (req.query.phone as string) || (req.headers['x-farmer-phone'] as string);
  }

  const result = await transactionService.getMyTransactions({
    farmerId,
    phone,
    status: req.query.status as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 10,
  });

  sendResponse(res, 200, result.transactions, undefined, result.pagination);
});

/**
 * Supplier views incoming rental requests
 */
export const getSupplierRequests = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const result = await transactionService.getSupplierRequests(supplierId, {
    status: req.query.status as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 10,
  });

  res.status(200).json({
    success: true,
    data: result.requests,
    pagination: result.pagination,
    counts: result.counts,
  });
});

/**
 * Supplier views confirmed & completed transactions
 */
export const getSupplierTransactions = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const result = await transactionService.getSupplierTransactions(supplierId, {
    status: req.query.status as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 10,
  });

  sendResponse(res, 200, result.transactions, undefined, result.pagination);
});

/**
 * View single transaction by ID with role & ownership enforcement
 */
export const getTransactionById = catchAsync(async (req: Request, res: Response) => {
  const caller = req.admin
    ? { role: req.admin.role, id: req.admin.id }
    : req.supplier
    ? { role: 'supplier', id: req.supplier.id }
    : req.customer
    ? { role: 'customer', id: req.customer.id, phone: req.customer.phone }
    : req.query.phone
    ? { role: 'customer', phone: req.query.phone as string }
    : undefined;

  const transaction = await transactionService.getTransactionById(req.params.id as string, caller);
  sendResponse(res, 200, transaction);
});

/**
 * Cancel transaction (Farmer or Admin)
 */
export const cancelTransaction = catchAsync(async (req: Request, res: Response) => {
  const actor = req.admin
    ? { role: req.admin.role, id: req.admin.id, name: 'Admin' }
    : req.customer
    ? { role: 'customer', id: req.customer.id, phone: req.customer.phone, name: req.customer.name }
    : {
        role: 'customer',
        phone: (req.query.phone || req.body.phone || req.headers['x-farmer-phone']) as string,
        name: req.body.name || 'Farmer',
      };

  const reason = req.body.reason || req.body.cancellationReason || req.body.note;
  const transaction = await transactionService.cancelTransaction(
    req.params.id as string,
    actor,
    reason
  );
  sendResponse(res, 200, transaction, 'Transaction cancelled successfully');
});

/**
 * Supplier confirms transaction
 */
export const confirmTransaction = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const transaction = await transactionService.confirmTransaction(
    req.params.id as string,
    supplierId,
    req.body.note
  );
  sendResponse(res, 200, transaction, 'Transaction confirmed successfully');
});

/**
 * Supplier rejects transaction
 */
export const rejectTransaction = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const reason = req.body.reason || req.body.rejectionReason || req.body.note;
  const transaction = await transactionService.rejectTransaction(
    req.params.id as string,
    supplierId,
    reason
  );
  sendResponse(res, 200, transaction, 'Transaction rejected successfully');
});

/**
 * Supplier marks transaction complete
 */
export const completeTransaction = catchAsync(async (req: Request, res: Response) => {
  const supplierId = req.supplier?.id;
  if (!supplierId) {
    throw new ApiError(401, 'Supplier authentication required');
  }

  const transaction = await transactionService.completeTransaction(
    req.params.id as string,
    supplierId,
    req.body.finalTotal !== undefined ? Number(req.body.finalTotal) : undefined,
    req.body.note
  );
  sendResponse(res, 200, transaction, 'Transaction marked complete');
});

/**
 * Farmer confirms completion
 */
export const confirmCompletion = catchAsync(async (req: Request, res: Response) => {
  const actor = req.customer
    ? { id: req.customer.id, phone: req.customer.phone, name: req.customer.name }
    : {
        id: req.body.farmerId,
        phone: (req.query.phone || req.body.phone || req.headers['x-farmer-phone']) as string,
        name: req.body.name || 'Farmer',
      };

  const transaction = await transactionService.confirmCompletion(
    req.params.id as string,
    actor,
    req.body.note
  );
  sendResponse(res, 200, transaction, 'Completion confirmed successfully');
});

/**
 * Admin: List all transactions with full filtering, search, pagination
 */
export const getAdminTransactions = catchAsync(async (req: Request, res: Response) => {
  const result = await transactionService.getAdminTransactions({
    status: req.query.status as string,
    startDate: req.query.startDate as string,
    endDate: req.query.endDate as string,
    search: req.query.search as string,
    village: req.query.village as string,
    taluka: req.query.taluka as string,
    supplierId: req.query.supplierId as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 15,
  });

  res.status(200).json({
    success: true,
    data: result.transactions,
    pagination: result.pagination,
    statusCounts: result.statusCounts,
    summary: result.summary,
  });
});

/**
 * Admin: List only COMPLETED transactions
 */
export const getAdminCompletedTransactions = catchAsync(async (req: Request, res: Response) => {
  const result = await transactionService.getAdminCompletedTransactions({
    startDate: req.query.startDate as string,
    endDate: req.query.endDate as string,
    search: req.query.search as string,
    village: req.query.village as string,
    taluka: req.query.taluka as string,
    supplierId: req.query.supplierId as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 15,
  });

  res.status(200).json({
    success: true,
    data: result.transactions,
    pagination: result.pagination,
    statusCounts: result.statusCounts,
    summary: result.summary,
  });
});

/**
 * Admin: Export transactions (xlsx / csv / pdf)
 * Query param: format=xlsx|csv|pdf (default xlsx)
 */
export const exportAdminTransactions = catchAsync(async (req: Request, res: Response) => {
  const format = (req.query.format as string || 'xlsx') as 'xlsx' | 'csv' | 'pdf';
  if (!['xlsx', 'csv', 'pdf'].includes(format)) {
    throw new ApiError(400, 'Invalid export format. Use xlsx, csv, or pdf.');
  }

  const { buffer, mimeType, filename } = await transactionService.exportTransactionsToBuffer(
    {
      status: req.query.status as string,
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
      search: req.query.search as string,
      village: req.query.village as string,
      taluka: req.query.taluka as string,
      supplierId: req.query.supplierId as string,
    },
    format
  );

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('X-Export-Rows', String(buffer.length));
  res.send(buffer);
});
