import mongoose, { Schema } from 'mongoose';
import type { ITransaction } from '../types/index.js';

// ---- Snapshot sub-schemas (immutable captures at transaction creation) ----

const equipmentSnapshotSchema = new Schema(
  {
    equipmentId: { type: Schema.Types.ObjectId, ref: 'Equipment', required: true },
    name: {
      en: { type: String, required: true },
      mr: { type: String, required: true },
      hi: { type: String, required: true },
    },
    brand: { type: String },
    equipmentModel: { type: String },
    categoryName: { type: String },
    pricingType: { type: String },
    images: { type: [String], default: [] },
    specifications: { type: Schema.Types.Mixed },
  },
  { _id: false }
);

const supplierSnapshotSchema = new Schema(
  {
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    supplierName: { type: String, required: true },
    ownerName: { type: String },
    phone: { type: String, required: true },
    whatsappNumber: { type: String },
    village: { type: String },
    taluka: { type: String },
    district: { type: String },
    verified: { type: Boolean, default: false },
    profileImage: { type: String },
  },
  { _id: false }
);

const farmerSnapshotSchema = new Schema(
  {
    farmerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    village: { type: String },
    taluka: { type: String },
  },
  { _id: false }
);

// ---- Rental details sub-schema ----

const rentalDetailsSchema = new Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    durationHours: { type: Number, min: 0 },
    durationAcres: { type: Number, min: 0 },
    quantity: { type: Number, default: 1, min: 1 },
    rateType: {
      type: String,
      enum: ['per_hour', 'per_acre', 'per_day', 'per_trip', 'negotiable', 'contact'],
      default: 'per_day',
    },
    agreedRate: { type: Number, required: true, min: 0 },
    estimatedTotal: { type: Number, min: 0 },
    finalTotal: { type: Number, min: 0 },
    farmerNotes: { type: String, trim: true, maxlength: 1000 },
    supplierNotes: { type: String, trim: true, maxlength: 1000 },
    negotiationNotes: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

// ---- Location sub-schema ----

const transactionLocationSchema = new Schema(
  {
    villageName: { type: String },
    talukaName: { type: String },
    district: { type: String, default: 'Satara' },
    state: { type: String, default: 'Maharashtra' },
    coordinates: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
  },
  { _id: false }
);

// ---- Confirmation status sub-schema ----

const confirmationStatusSchema = new Schema(
  {
    farmerConfirmed: { type: Boolean, default: false },
    supplierConfirmed: { type: Boolean, default: false },
    farmerConfirmedAt: { type: Date },
    supplierConfirmedAt: { type: Date },
  },
  { _id: false }
);

// ---- Timeline entry sub-schema ----

const transactionTimelineSchema = new Schema(
  {
    status: {
      type: String,
      enum: [
        'REQUESTED',
        'NEGOTIATING',
        'AGREED',
        'PENDING_CONFIRMATION',
        'CONFIRMED',
        'COMPLETED',
        'CANCELLED',
        'REJECTED',
        'DISPUTED',
      ],
      required: true,
    },
    timestamp: { type: Date, default: Date.now },
    updatedBy: { type: String, required: true },
    role: { type: String, enum: ['farmer', 'customer', 'supplier', 'admin', 'system'] },
    note: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false }
);

// ---- Main Transaction Schema ----

const transactionSchema = new Schema<ITransaction>(
  {
    transactionNumber: {
      type: String,
      unique: true,
      // Populated by service before save: KR-2026-000001
    },

    // Live references (for admin joins, not for history)
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
      index: true,
    },
    supplierId: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      required: [true, 'Supplier ID is required'],
      index: true,
    },
    equipmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Equipment',
      required: [true, 'Equipment ID is required'],
      index: true,
    },

    // Immutable snapshots
    equipmentSnapshot: { type: equipmentSnapshotSchema, required: true },
    supplierSnapshot: { type: supplierSnapshotSchema, required: true },
    farmerSnapshot: { type: farmerSnapshotSchema, required: true },

    // Rental details
    rentalDetails: { type: rentalDetailsSchema, required: true },

    // Location
    location: { type: transactionLocationSchema },

    // Status
    status: {
      type: String,
      enum: [
        'REQUESTED',
        'NEGOTIATING',
        'AGREED',
        'PENDING_CONFIRMATION',
        'CONFIRMED',
        'COMPLETED',
        'CANCELLED',
        'REJECTED',
        'DISPUTED',
      ],
      default: 'REQUESTED',
      index: true,
    },

    // Confirmation statuses
    confirmationStatus: {
      type: confirmationStatusSchema,
      default: () => ({
        farmerConfirmed: false,
        supplierConfirmed: false,
      }),
    },

    // Cancellation
    cancellationReason: { type: String, trim: true, maxlength: 500 },
    cancelledBy: { type: String, enum: ['farmer', 'customer', 'supplier', 'admin'] },
    cancelledAt: { type: Date },

    // Rejection
    rejectionReason: { type: String, trim: true, maxlength: 500 },

    // Dispute
    disputeReason: { type: String, trim: true, maxlength: 1000 },

    // Audit timeline
    timeline: {
      type: [transactionTimelineSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// ---- Indexes ----
transactionSchema.index({ supplierId: 1, status: 1 });
transactionSchema.index({ farmerId: 1, createdAt: -1 });
transactionSchema.index({ supplierId: 1, createdAt: -1 });
transactionSchema.index({ equipmentId: 1, status: 1 });
transactionSchema.index({ status: 1, createdAt: -1 });
transactionSchema.index({ 'farmerSnapshot.phone': 1, createdAt: -1 });
transactionSchema.index({ createdAt: -1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
