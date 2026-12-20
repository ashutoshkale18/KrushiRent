import { Admin } from '../models/Admin.js';
import { ApiError } from '../utils/ApiError.js';
import type { AdminRole } from '../types/index.js';

export const listAdmins = async () => {
  return Admin.find()
    .select('-passwordHash')
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();
};

export const createAdmin = async (
  data: {
    name: string;
    email: string;
    password: string;
    role?: AdminRole;
  },
  currentAdminId?: string
) => {
  const email = data.email.toLowerCase().trim();
  const existing = await Admin.findOne({ email });
  if (existing) {
    throw new ApiError(400, 'Admin with this email already exists');
  }

  const admin = new Admin({
    name: data.name.trim(),
    email,
    passwordHash: data.password,
    role: 'admin',
    active: true,
    createdBy: currentAdminId,
  });

  await admin.save();
  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    active: admin.active,
    createdBy: admin.createdBy,
    createdAt: admin.createdAt,
  };
};

export const updateAdmin = async (
  adminId: string,
  updates: {
    name?: string;
    email?: string;
    password?: string;
    role?: AdminRole;
    active?: boolean;
  },
  currentAdminId?: string
) => {
  if (currentAdminId && adminId === currentAdminId && updates.active === false) {
    throw new ApiError(400, 'Super admin cannot deactivate their own account');
  }

  const admin = await Admin.findById(adminId);
  if (!admin) {
    throw new ApiError(404, 'Admin not found');
  }

  // Prevent deactivating the final active super_admin
  if (updates.active === false && admin.role === 'super_admin' && admin.active) {
    const activeSuperAdminCount = await Admin.countDocuments({ role: 'super_admin', active: true });
    if (activeSuperAdminCount <= 1) {
      throw new ApiError(400, 'Cannot deactivate the final active super_admin account');
    }
  }

  if (updates.name) admin.name = updates.name.trim();
  if (updates.email) admin.email = updates.email.toLowerCase().trim();
  if (updates.role) admin.role = updates.role;
  if (typeof updates.active === 'boolean') admin.active = updates.active;
  if (updates.password) {
    admin.passwordHash = updates.password;
  }

  await admin.save();
  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    active: admin.active,
    updatedAt: admin.updatedAt,
  };
};

export const deactivateAdmin = async (adminId: string, currentAdminId: string) => {
  return updateAdmin(adminId, { active: false }, currentAdminId);
};

export const activateAdmin = async (adminId: string) => {
  return updateAdmin(adminId, { active: true });
};

export const deleteAdmin = async (adminId: string, currentAdminId: string) => {
  if (adminId === currentAdminId) {
    throw new ApiError(400, 'Super admin cannot delete their own account');
  }

  const admin = await Admin.findById(adminId);
  if (!admin) {
    throw new ApiError(404, 'Admin not found');
  }

  // Prevent removing the final active super_admin
  if (admin.role === 'super_admin') {
    const activeSuperAdminCount = await Admin.countDocuments({ role: 'super_admin', active: true });
    if (activeSuperAdminCount <= 1) {
      throw new ApiError(400, 'Cannot remove the final active super_admin account');
    }
  }

  await Admin.findByIdAndDelete(adminId);
  return { message: 'Admin removed successfully' };
};
