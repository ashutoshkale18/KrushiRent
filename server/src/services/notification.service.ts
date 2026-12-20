import { Notification } from '../models/Notification.js';
import type { NotificationRecipient, NotificationType, MultilingualText } from '../types/index.js';
import mongoose from 'mongoose';

interface CreateNotificationParams {
  recipientRole: NotificationRecipient;
  recipientSupplierId?: string | mongoose.Types.ObjectId;
  recipientAdminId?: string | mongoose.Types.ObjectId;
  recipientPhone?: string;
  title: MultilingualText;
  message: MultilingualText;
  type: NotificationType;
  referenceId?: string | mongoose.Types.ObjectId;
}

export const createNotification = async (params: CreateNotificationParams) => {
  return Notification.create({
    recipientRole: params.recipientRole,
    recipientSupplierId: params.recipientSupplierId,
    recipientAdminId: params.recipientAdminId,
    recipientPhone: params.recipientPhone,
    title: params.title,
    message: params.message,
    type: params.type,
    referenceId: params.referenceId,
  });
};

export const getNotifications = async (
  recipientRole: NotificationRecipient,
  identifier?: string,
  unreadOnly = false,
  limit = 20
) => {
  const query: Record<string, any> = { recipientRole };

  if (recipientRole === 'supplier' && identifier) {
    query.recipientSupplierId = identifier;
  } else if (recipientRole === 'admin' && identifier) {
    // Admin notifications can be general or targeted
    query.$or = [{ recipientAdminId: identifier }, { recipientAdminId: { $exists: false } }, { recipientAdminId: null }];
  } else if (recipientRole === 'farmer' && identifier) {
    query.recipientPhone = identifier;
  }

  if (unreadOnly) {
    query.read = false;
  }

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ ...query, read: false }),
  ]);

  return { notifications, unreadCount };
};

export const markAsRead = async (notificationId: string) => {
  return Notification.findByIdAndUpdate(notificationId, { read: true }, { new: true });
};

export const markAllAsRead = async (
  recipientRole: NotificationRecipient,
  identifier?: string
) => {
  const query: Record<string, any> = { recipientRole, read: false };

  if (recipientRole === 'supplier' && identifier) {
    query.recipientSupplierId = identifier;
  } else if (recipientRole === 'admin') {
    // Admin marks all admin notifications read
  } else if (recipientRole === 'farmer' && identifier) {
    query.recipientPhone = identifier;
  }

  return Notification.updateMany(query, { $set: { read: true } });
};
