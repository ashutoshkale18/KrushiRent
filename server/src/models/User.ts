import mongoose, { Schema } from 'mongoose';
import type { IUser } from '../types/index.js';

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
    },
    role: {
      type: String,
      enum: ['customer', 'farmer'],
      default: 'customer',
    },
    preferredLanguage: {
      type: String,
      enum: ['mr', 'hi', 'en'],
      default: 'mr',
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
    favorites: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Equipment',
      },
    ],
    recentSearches: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ phone: 1 }, { unique: true });
userSchema.index({ location: '2dsphere' });

export const User = mongoose.model<IUser>('User', userSchema);
