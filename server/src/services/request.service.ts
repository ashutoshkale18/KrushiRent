import { EquipmentRequest } from '../models/EquipmentRequest.js';
import type { z } from 'zod';
import type { createEquipmentRequestSchema } from '../validators/index.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyCaptchaToken } from '../utils/captcha.js';

import mongoose from 'mongoose';

export const createRequest = async (
  data: z.infer<typeof createEquipmentRequestSchema>['body'],
  remoteIp?: string
) => {
  // Reject bot submissions that fill the hidden honeypot field
  if (data.website && data.website.trim().length > 0) {
    throw new ApiError(400, 'Invalid request submission');
  }

  await verifyCaptchaToken(data.captchaToken, remoteIp);

  const cleanPhone = data.userPhone?.trim() || undefined;
  const cleanEquipName = data.equipmentName?.trim();

  // Prevent duplicate open requests from the same phone number within 24 hours
  if (cleanPhone && cleanEquipName) {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const duplicate = await EquipmentRequest.findOne({
      userPhone: cleanPhone,
      status: 'open',
      equipmentName: { $regex: new RegExp(`^${cleanEquipName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      createdAt: { $gte: oneDayAgo },
    } as any).lean();
    if (duplicate) {
      throw new ApiError(429, 'A similar request for this phone number is already open. Please wait for a response.');
    }
  }

  const cleanData: any = {
    equipmentName: cleanEquipName,
    description: data.description?.trim() || undefined,
    userName: data.userName?.trim() || undefined,
    userPhone: cleanPhone,
  };

  if (data.village && mongoose.Types.ObjectId.isValid(data.village)) {
    cleanData.village = data.village;
  }
  if (data.taluka && mongoose.Types.ObjectId.isValid(data.taluka)) {
    cleanData.taluka = data.taluka;
  }
  if (data.location?.coordinates?.length === 2) {
    cleanData.location = data.location;
  }

  return EquipmentRequest.create(cleanData);
};

export const getAllRequests = async (page: number = 1, limit: number = 20) => {
  const skip = (page - 1) * limit;
  const [data, total] = await Promise.all([
    EquipmentRequest.find()
      .populate('village', 'villageName')
      .populate('taluka', 'talukaName')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    EquipmentRequest.countDocuments()
  ]);

  return { data, total };
};

export const updateRequestStatus = async (id: string, status: string, adminNotes?: string) => {
  const request = await EquipmentRequest.findByIdAndUpdate(
    id,
    { status, adminNotes },
    { new: true, runValidators: true }
  );

  if (!request) {
    throw new ApiError(404, 'Equipment request not found');
  }

  return request;
};
