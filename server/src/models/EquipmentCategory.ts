import mongoose, { Schema } from 'mongoose';
import type { IEquipmentCategory } from '../types/index.js';

const equipmentCategorySchema = new Schema<IEquipmentCategory>(
  {
    name: {
      en: { type: String, required: true, trim: true },
      mr: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    description: {
      en: { type: String, trim: true },
      mr: { type: String, trim: true },
      hi: { type: String, trim: true },
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    icon: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
      trim: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

equipmentCategorySchema.index({ slug: 1 }, { unique: true });
equipmentCategorySchema.index({ active: 1, sortOrder: 1 });

export const EquipmentCategory = mongoose.model<IEquipmentCategory>('EquipmentCategory', equipmentCategorySchema);
