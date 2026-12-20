import mongoose, { Schema } from 'mongoose';
import type { IRentalDeal } from '../types/index.js';

const rentalDealTimelineSchema = new Schema(
  {
    status: {
      type: String,
      enum: ['requested', 'confirmed', 'rejected', 'in_progress', 'completed', 'cancelled'],
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    updatedBy: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const rentalDealSchema = new Schema<IRentalDeal>(
  {
    equipmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Equipment',
      required: [true, 'Equipment ID is required'],
      index: true,
    },
    supplierId: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      required: [true, 'Supplier ID is required'],
      index: true,
    },
    farmerName: {
      type: String,
      required: [true, 'Farmer name is required'],
      trim: true,
      maxlength: 100,
    },
    farmerPhone: {
      type: String,
      required: [true, 'Farmer phone number is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
      index: true,
    },
    farmerVillage: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
    },
    farmerTaluka: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    durationHours: {
      type: Number,
      min: 0,
    },
    durationAcres: {
      type: Number,
      min: 0,
    },
    rateType: {
      type: String,
      enum: ['per_hour', 'per_acre', 'per_day', 'per_trip', 'negotiable', 'contact'],
      default: 'per_day',
    },
    agreedRate: {
      type: Number,
      required: [true, 'Agreed rate is required'],
      min: 0,
    },
    estimatedTotal: {
      type: Number,
      min: 0,
    },
    finalTotal: {
      type: Number,
      min: 0,
    },
    status: {
      type: String,
      enum: ['requested', 'confirmed', 'rejected', 'in_progress', 'completed', 'cancelled'],
      default: 'requested',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    farmerNotes: {
      type: String,
      trim: true,
    },
    supplierNotes: {
      type: String,
      trim: true,
    },
    timeline: {
      type: [rentalDealTimelineSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Query optimization indexes
rentalDealSchema.index({ supplierId: 1, status: 1 });
rentalDealSchema.index({ farmerPhone: 1, createdAt: -1 });
rentalDealSchema.index({ status: 1, createdAt: -1 });
rentalDealSchema.index({ equipmentId: 1, status: 1 });
rentalDealSchema.index({ createdAt: -1 });

export const RentalDeal = mongoose.model<IRentalDeal>('RentalDeal', rentalDealSchema);
