import mongoose, { Schema } from 'mongoose';
import type { IContactLog } from '../types/index.js';

const contactLogSchema = new Schema<IContactLog>(
  {
    supplierId: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
      index: true,
    },
    equipmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Equipment',
      index: true,
    },
    contactType: {
      type: String,
      enum: ['call', 'whatsapp'],
      required: true,
    },
    language: {
      type: String,
      enum: ['mr', 'hi', 'en'],
      default: 'mr',
    },
    source: {
      type: String,
      enum: ['equipment_detail', 'equipment_card', 'supplier_profile'],
      default: 'equipment_detail',
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

contactLogSchema.index({ supplierId: 1, contactType: 1, timestamp: -1 });
contactLogSchema.index({ equipmentId: 1, timestamp: -1 });

export const ContactLog = mongoose.model<IContactLog>('ContactLog', contactLogSchema);
