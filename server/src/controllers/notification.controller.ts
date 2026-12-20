import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as notificationService from '../services/notification.service.js';
import type { NotificationRecipient } from '../types/index.js';

export const getNotifications = catchAsync(async (req: Request, res: Response) => {
  let role: NotificationRecipient = 'admin';
  let identifier: string | undefined;

  if (req.supplier?.id) {
    role = 'supplier';
    identifier = req.supplier.id;
  } else if (req.admin?.id) {
    role = 'admin';
    identifier = req.admin.id;
  } else if (req.customer?.phone) {
    role = 'farmer';
    identifier = req.customer.phone;
  } else if (req.query.phone) {
    role = 'farmer';
    identifier = req.query.phone as string;
  }

  const unreadOnly = req.query.unread === 'true';
  const limit = req.query.limit ? Number(req.query.limit) : 20;

  const result = await notificationService.getNotifications(role, identifier, unreadOnly, limit);
  sendResponse(res, 200, result);
});

export const markAsRead = catchAsync(async (req: Request, res: Response) => {
  const updated = await notificationService.markAsRead(req.params.id as string);
  sendResponse(res, 200, updated, 'Notification marked as read');
});

export const markAllAsRead = catchAsync(async (req: Request, res: Response) => {
  let role: NotificationRecipient = 'admin';
  let identifier: string | undefined;

  if (req.supplier?.id) {
    role = 'supplier';
    identifier = req.supplier.id;
  } else if (req.admin?.id) {
    role = 'admin';
    identifier = req.admin.id;
  } else if (req.customer?.phone) {
    role = 'farmer';
    identifier = req.customer.phone;
  } else if (req.query.phone) {
    role = 'farmer';
    identifier = req.query.phone as string;
  }

  await notificationService.markAllAsRead(role, identifier);
  sendResponse(res, 200, { success: true }, 'All notifications marked as read');
});
