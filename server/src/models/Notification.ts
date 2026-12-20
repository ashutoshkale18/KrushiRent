import mongoose, { Schema } from 'mongoose';
import type { INotification } from '../types/index.js';

const notificationSchema = new Schema<INotification>(
  {
    recipientRole: {
      type: String,
      enum: ['supplier', 'farmer', 'admin'],
      required: true,
      index: true,
    },
    recipientSupplierId: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      index: true,
    },
    recipientAdminId: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      index: true,
    },
    recipientPhone: {
      type: String,
      trim: true,
      index: true,
    },
    title: {
      en: { type: String, required: true, trim: true },
      mr: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    message: {
      en: { type: String, required: true, trim: true },
      mr: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    type: {
      type: String,
      enum: [
        'deal_requested',
        'deal_confirmed',
        'deal_rejected',
        'deal_completed',
        'deal_cancelled',
        'system',
      ],
      default: 'system',
    },
    referenceId: {
      type: Schema.Types.ObjectId,
      ref: 'RentalDeal',
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipientRole: 1, recipientSupplierId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, recipientPhone: 1, read: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, recipientAdminId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
