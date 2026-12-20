import mongoose, { Schema } from 'mongoose';
import type { IEquipmentRequest } from '../types/index.js';

const equipmentRequestSchema = new Schema<IEquipmentRequest>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    userName: {
      type: String,
      trim: true,
    },
    userPhone: {
      type: String,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
    },
    equipmentName: {
      type: String,
      required: [true, 'Equipment name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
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
    status: {
      type: String,
      enum: ['pending', 'contacted', 'resolved', 'closed', 'reviewed', 'fulfilled', 'rejected'],
      default: 'pending',
    },
    adminNotes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

equipmentRequestSchema.index({ status: 1, createdAt: -1 });
equipmentRequestSchema.index({ userId: 1 });
equipmentRequestSchema.index({ location: '2dsphere' });

export const EquipmentRequest = mongoose.model<IEquipmentRequest>('EquipmentRequest', equipmentRequestSchema);
