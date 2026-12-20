import mongoose, { Schema } from 'mongoose';
import type { IEquipment } from '../types/index.js';

const equipmentSchema = new Schema<IEquipment>(
  {
    supplierId: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      required: [true, 'Supplier is required'],
      index: true,
    },
    name: {
      en: { type: String, required: true, trim: true },
      mr: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'EquipmentCategory',
      required: [true, 'Category is required'],
      index: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    equipmentModel: {
      type: String,
      trim: true,
    },
    description: {
      en: { type: String, trim: true },
      mr: { type: String, trim: true },
      hi: { type: String, trim: true },
    },
    images: {
      type: [String],
      default: [],
    },
    specifications: [
      {
        key: { type: String, required: true, trim: true },
        value: { type: String, required: true, trim: true },
        unit: { type: String, trim: true },
        _id: false,
      },
    ],
    pricingType: {
      type: String,
      enum: ['per_hour', 'per_acre', 'per_day', 'per_trip', 'negotiable', 'contact'],
      default: 'contact',
    },
    estimatedPrice: {
      min: { type: Number, min: 0 },
      max: { type: Number, min: 0 },
      currency: { type: String, default: 'INR' },
    },
    negotiable: {
      type: Boolean,
      default: true,
    },
    availability: {
      type: String,
      enum: ['available', 'busy', 'maintenance', 'seasonal'],
      default: 'available',
    },
    keywords: {
      type: [String],
      default: [],
    },
    bookedDates: [
      {
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        dealId: { type: Schema.Types.ObjectId, ref: 'RentalDeal' },
        _id: false,
      },
    ],
    active: {
      type: Boolean,
      default: true,
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Compound text index for multilingual search
// Note: MongoDB allows only ONE text index per collection
equipmentSchema.index(
  {
    'name.en': 'text',
    'name.mr': 'text',
    'name.hi': 'text',
    keywords: 'text',
    brand: 'text',
  },
  {
    weights: {
      'name.en': 10,
      'name.mr': 10,
      'name.hi': 10,
      keywords: 5,
      brand: 3,
    },
    name: 'equipment_text_search',
    default_language: 'none', // Disable stemming for Devanagari compatibility
  }
);

// Query optimization indexes
equipmentSchema.index({ availability: 1, active: 1 });
equipmentSchema.index({ active: 1, createdAt: -1 });
equipmentSchema.index({ supplierId: 1, active: 1 });
equipmentSchema.index({ categoryId: 1, active: 1 });
equipmentSchema.index({ active: 1, pricingType: 1 });

export const Equipment = mongoose.model<IEquipment>('Equipment', equipmentSchema);
