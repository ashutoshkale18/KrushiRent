import mongoose, { Schema } from 'mongoose';
import type { Document, Types } from 'mongoose';

export interface IImportRowError {
  row: number;
  field: string;
  value: string;
  reason: string;
}

export interface IImportLog extends Document {
  _id: Types.ObjectId;
  adminId: Types.ObjectId;
  filename: string;
  fileType: 'xlsx' | 'xls' | 'csv' | 'pdf';
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  insertedSuppliers: number;
  insertedEquipment: number;
  skippedSuppliers: number;
  skippedEquipment: number;
  rowErrors: IImportRowError[];
  status: 'parsed' | 'validated' | 'confirmed' | 'failed';
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const importLogSchema = new Schema<IImportLog>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
    },
    filename: {
      type: String,
      required: true,
      trim: true,
    },
    fileType: {
      type: String,
      enum: ['xlsx', 'xls', 'csv', 'pdf'],
      required: true,
    },
    totalRows: { type: Number, default: 0 },
    validRows: { type: Number, default: 0 },
    invalidRows: { type: Number, default: 0 },
    duplicateRows: { type: Number, default: 0 },
    insertedSuppliers: { type: Number, default: 0 },
    insertedEquipment: { type: Number, default: 0 },
    skippedSuppliers: { type: Number, default: 0 },
    skippedEquipment: { type: Number, default: 0 },
    rowErrors: [
      {
        row: { type: Number, required: true },
        field: { type: String, required: true },
        value: { type: String, default: '' },
        reason: { type: String, required: true },
        _id: false,
      },
    ],
    status: {
      type: String,
      enum: ['parsed', 'validated', 'confirmed', 'failed'],
      default: 'parsed',
    },
    completedAt: Date,
  },
  {
    timestamps: true,
  }
);

importLogSchema.index({ adminId: 1, createdAt: -1 });
importLogSchema.index({ status: 1 });

export const ImportLog = mongoose.model<IImportLog>('ImportLog', importLogSchema);
