import mongoose, { Schema } from 'mongoose';
import type { ILocation } from '../types/index.js';

const locationSchema = new Schema<ILocation>(
  {
    state: {
      type: String,
      required: true,
      default: 'Maharashtra',
      trim: true,
    },
    district: {
      type: String,
      required: true,
      default: 'Satara',
      trim: true,
    },
    taluka: {
      type: String,
      required: true,
      trim: true,
    },
    talukaName: {
      en: { type: String, required: true, trim: true },
      mr: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    village: {
      type: String,
      trim: true,
    },
    villageName: {
      en: { type: String, trim: true },
      mr: { type: String, trim: true },
      hi: { type: String, trim: true },
    },
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number],
        validate: {
          validator: function (coords: number[]) {
            if (!coords || coords.length === 0) return true;
            return (
              coords.length === 2 &&
              coords[0]! >= -180 && coords[0]! <= 180 && // longitude
              coords[1]! >= -90 && coords[1]! <= 90    // latitude
            );
          },
          message: 'Coordinates must be valid [longitude, latitude]',
        },
      },
    },
    type: {
      type: String,
      enum: ['taluka', 'village'],
      required: true,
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

// Geo index
locationSchema.index({ coordinates: '2dsphere' });

// Query optimization
locationSchema.index({ type: 1, district: 1, taluka: 1 });
locationSchema.index({ active: 1 });

// Ensure unique taluka + village combination within a district
locationSchema.index(
  { district: 1, taluka: 1, village: 1 },
  { unique: true, partialFilterExpression: { type: 'village' } }
);

// Ensure unique taluka within a district
locationSchema.index(
  { district: 1, taluka: 1 },
  { unique: true, partialFilterExpression: { type: 'taluka' } }
);

export const Location = mongoose.model<ILocation>('Location', locationSchema);
