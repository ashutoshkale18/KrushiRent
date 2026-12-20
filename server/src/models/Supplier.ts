import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import type { ISupplier } from '../types/index.js';

const supplierSchema = new Schema<ISupplier>(
  {
    supplierName: {
      type: String,
      required: [true, 'Supplier name is required'],
      trim: true,
      maxlength: 200,
    },
    ownerName: {
      type: String,
      required: [true, 'Owner name is required'],
      trim: true,
      maxlength: 100,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      select: false,
    },
    whatsappNumber: {
      type: String,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
    },
    address: {
      line1: { type: String, required: true, trim: true },
      line2: { type: String, trim: true },
      landmark: { type: String, trim: true },
    },
    village: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      required: true,
    },
    taluka: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      required: true,
    },
    district: {
      type: String,
      default: 'Satara',
      trim: true,
    },
    state: {
      type: String,
      default: 'Maharashtra',
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: function (coords: number[]) {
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
    languages: {
      type: [{ type: String, enum: ['mr', 'hi', 'en'] }],
      default: ['mr'],
    },
    profileImage: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Suspended'],
      default: 'Pending',
    },
    verified: {
      type: Boolean,
      default: false,
    },
    active: {
      type: Boolean,
      default: true,
    },
    images: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
    },
    lastLogin: {
      type: Date,
    },
    profileViews: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
supplierSchema.pre('save', async function () {
  if (this.isModified('passwordHash') && this.passwordHash) {
    const salt = await bcrypt.genSalt(12);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  }

  // Keep verified boolean and verificationStatus synchronized
  if (this.isModified('verificationStatus')) {
    this.verified = this.verificationStatus === 'Verified';
  } else if (this.isModified('verified')) {
    this.verificationStatus = this.verified ? 'Verified' : 'Pending';
  }
});

// Compare password method
supplierSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  if (!this.passwordHash) return false;
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Geospatial index for nearby queries
supplierSchema.index({ location: '2dsphere' });

// Query optimization indexes
supplierSchema.index({ phone: 1 }, { unique: true });
supplierSchema.index({ village: 1 });
supplierSchema.index({ taluka: 1 });
supplierSchema.index({ verificationStatus: 1, active: 1 });
supplierSchema.index({ verified: 1, active: 1 });
supplierSchema.index({ active: 1, createdAt: -1 });

export const Supplier = mongoose.model<ISupplier>('Supplier', supplierSchema);
