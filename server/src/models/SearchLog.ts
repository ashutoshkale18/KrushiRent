import mongoose, { Schema } from 'mongoose';
import type { ISearchLog } from '../types/index.js';

const searchLogSchema = new Schema<ISearchLog>(
  {
    query: {
      type: String,
      required: true,
      trim: true,
    },
    normalizedQuery: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    language: {
      type: String,
      enum: ['mr', 'hi', 'en'],
      required: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'EquipmentCategory',
    },
    village: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
    },
    taluka: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number],
      },
    },
    resultsFound: {
      type: Number,
      required: true,
      default: 0,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    // No timestamps needed since we have a custom timestamp field and these won't be updated
    timestamps: false, 
  }
);

searchLogSchema.index({ timestamp: -1 });
searchLogSchema.index({ normalizedQuery: 1 });
searchLogSchema.index({ location: '2dsphere' });

export const SearchLog = mongoose.model<ISearchLog>('SearchLog', searchLogSchema);
