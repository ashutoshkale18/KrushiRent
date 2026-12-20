import { Supplier } from '../models/Supplier.js';
import { Equipment } from '../models/Equipment.js';
import { ApiError } from '../utils/ApiError.js';
import type { z } from 'zod';
import type { createSupplierSchema } from '../validators/index.js';
import mongoose from 'mongoose';

export const getAllSuppliers = async (page: number = 1, limit: number = 20, search?: string, includeInactive: boolean = true) => {
  const skip = (page - 1) * limit;
  const query: any = {};

  if (!includeInactive) {
    query.active = true;
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { supplierName: { $regex: escaped, $options: 'i' } },
      { ownerName: { $regex: escaped, $options: 'i' } },
      { phone: { $regex: escaped, $options: 'i' } },
    ];
  }

  const [data, total] = await Promise.all([
    Supplier.find(query)
      .populate('village', 'villageName')
      .populate('taluka', 'talukaName')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Supplier.countDocuments(query),
  ]);

  return { data, total };
};

export const getSupplierById = async (
  id: string,
  includeInactive: boolean = true,
  onlyVerified: boolean = false
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Supplier ID');
  }

  const query: any = { _id: id };
  if (!includeInactive) {
    query.active = true;
  }
  if (onlyVerified) {
    query.active = true;
    query.verified = true;
  }

  const supplier = await Supplier.findOneAndUpdate(
    query,
    { $inc: { profileViews: 1 } },
    { new: true }
  )
    .populate('village', 'villageName')
    .populate('taluka', 'talukaName')
    .lean();

  if (!supplier) {
    throw new ApiError(404, 'Supplier not found');
  }

  const equipment = await Equipment.find({ supplierId: id, active: true })
    .populate('categoryId', 'name icon slug')
    .sort({ 'availability.status': 1, createdAt: -1 })
    .lean();

  return { ...supplier, equipment };
};

export const createSupplier = async (data: z.infer<typeof createSupplierSchema>['body']) => {
  const existingPhone = await Supplier.findOne({ phone: data.phone });
  if (existingPhone) {
    throw new ApiError(400, 'A supplier with this phone number already exists');
  }

  return Supplier.create(data as any);
};

export const updateSupplier = async (id: string, data: any) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Supplier ID');
  }

  if (data.phone) {
    const existingPhone = await Supplier.findOne({ phone: data.phone, _id: { $ne: id } });
    if (existingPhone) {
      throw new ApiError(400, 'A supplier with this phone number already exists');
    }
  }

  if (data.verificationStatus) {
    data.verified = data.verificationStatus === 'Verified';
    if (data.verificationStatus === 'Suspended' && data.active === undefined) {
      data.active = false;
    }
  } else if (data.verified !== undefined) {
    data.verificationStatus = data.verified ? 'Verified' : 'Pending';
  }

  const supplier = await Supplier.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  })
    .populate('village')
    .populate('taluka');

  if (!supplier) {
    throw new ApiError(404, 'Supplier not found');
  }

  return supplier;
};

export const updateSupplierStatus = async (
  id: string,
  status: 'Pending' | 'Verified' | 'Suspended',
  active?: boolean
) => {
  const updateData: Record<string, any> = {
    verificationStatus: status,
    verified: status === 'Verified',
  };

  if (active !== undefined) {
    updateData.active = active;
  } else if (status === 'Suspended') {
    updateData.active = false;
  }

  return updateSupplier(id, updateData);
};

export const deleteSupplier = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Supplier ID');
  }

  const supplier = await Supplier.findById(id);
  if (!supplier) {
    throw new ApiError(404, 'Supplier not found');
  }

  // Soft deactivation
  supplier.active = false;
  await supplier.save();
  return null;
};
