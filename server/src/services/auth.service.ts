import { Admin } from '../models/Admin.js';
import { Supplier } from '../models/Supplier.js';
import { User } from '../models/User.js';
import { generateTokens, verifyToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import type { z } from 'zod';
import type { loginSchema, customerLoginSchema } from '../validators/index.js';

export const loginAdmin = async (credentials: z.infer<typeof loginSchema>['body']) => {
  const admin = await Admin.findOne({ email: credentials.email.toLowerCase().trim() }).select('+passwordHash');
  
  if (!admin || !admin.active) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isMatch = await admin.comparePassword(credentials.password);
  
  if (!isMatch) {
    throw new ApiError(401, 'Invalid credentials');
  }

  admin.lastLogin = new Date();
  await admin.save({ validateBeforeSave: false });

  const tokens = generateTokens(admin._id.toString(), admin.role);

  return {
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
    ...tokens,
  };
};

export const loginCustomer = async (data: z.infer<typeof customerLoginSchema>['body']) => {
  const phone = data.phone.trim();
  let user = await User.findOne({ phone });

  if (!user) {
    user = new User({
      phone,
      name: data.name?.trim() || 'Farmer Customer',
      preferredLanguage: data.preferredLanguage || 'mr',
      role: 'customer',
    });
    await user.save();
  } else {
    let updated = false;
    if (data.name && (!user.name || user.name === 'Farmer Customer')) {
      user.name = data.name.trim();
      updated = true;
    }
    if (data.preferredLanguage && user.preferredLanguage !== data.preferredLanguage) {
      user.preferredLanguage = data.preferredLanguage;
      updated = true;
    }
    if (updated) {
      await user.save();
    }
  }

  const tokens = generateTokens(user._id.toString(), 'customer');

  return {
    customer: {
      id: user._id.toString(),
      name: user.name,
      phone: user.phone,
      preferredLanguage: user.preferredLanguage,
      role: 'customer',
    },
    ...tokens,
  };
};

export const refreshAuthTokens = async (refreshToken: string) => {
  if (!refreshToken) {
    throw new ApiError(400, 'Refresh token is required');
  }

  let payload: ReturnType<typeof verifyToken>;
  try {
    payload = verifyToken(refreshToken, 'refresh');
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  if (payload.type !== 'refresh') {
    throw new ApiError(401, 'Invalid token type');
  }

  if (payload.role === 'admin' || payload.role === 'super_admin') {
    const admin = await Admin.findById(payload.id).lean();
    if (!admin || !admin.active) {
      throw new ApiError(401, 'Admin account is inactive or not found');
    }
    return generateTokens(admin._id.toString(), admin.role);
  }

  if (payload.role === 'supplier') {
    const supplier = await Supplier.findById(payload.id).lean();
    if (!supplier || !supplier.active) {
      throw new ApiError(401, 'Supplier account is inactive or not found');
    }
    return generateTokens(supplier._id.toString(), 'supplier');
  }

  const user = await User.findById(payload.id).lean();
  if (!user) {
    throw new ApiError(401, 'User account not found');
  }
  return generateTokens(user._id.toString(), 'customer');
};
