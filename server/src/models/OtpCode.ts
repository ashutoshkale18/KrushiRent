import mongoose, { Schema, type Document } from 'mongoose';

export type OtpPurpose = 'supplier_register' | 'farmer_request';

export interface IOtpCode extends Document {
  phone: string;
  purpose: OtpPurpose;
  codeHash: string;
  attempts: number;
  verified: boolean;
  expiresAt: Date;
  createdAt: Date;
}

const otpCodeSchema = new Schema<IOtpCode>(
  {
    phone: { type: String, required: true, trim: true, index: true },
    purpose: {
      type: String,
      enum: ['supplier_register', 'farmer_request'],
      required: true,
    },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

otpCodeSchema.index({ phone: 1, purpose: 1 });

export const OtpCode = mongoose.model<IOtpCode>('OtpCode', otpCodeSchema);
