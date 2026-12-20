import type { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { verifyToken } from '../utils/jwt.js';
import { Admin } from '../models/Admin.js';
import { Supplier } from '../models/Supplier.js';
import { User } from '../models/User.js';
import { catchAsync } from '../utils/catchAsync.js';
import type { UserRole, AdminRole } from '../types/index.js';

// Extend Express Request interface to include all roles
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: UserRole | string;
        phone?: string;
        name?: string;
      };
      admin?: {
        id: string;
        role: AdminRole | string;
      };
      supplier?: {
        id: string;
        phone: string;
        name: string;
        role: 'supplier';
      };
      customer?: {
        id: string;
        phone: string;
        name?: string;
        role: 'customer';
      };
    }
  }
}

/**
 * Protect routes restricted to administrators (admin or super_admin).
 * Strictly checks decoded JWT role before database lookup.
 */
export const protectAdmin = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new ApiError(401, 'Not authorized to access this route. Missing token.'));
  }

  try {
    const decoded = verifyToken(token, 'access');

    // Strict role check: supplier or customer tokens cannot access admin routes
    if (decoded.role !== 'admin' && decoded.role !== 'super_admin') {
      return next(new ApiError(403, 'Forbidden. Administrator access required.'));
    }

    const adminUser = await Admin.findById(decoded.id);
    if (!adminUser || !adminUser.active) {
      return next(new ApiError(401, 'The admin user belonging to this token no longer exists or is inactive.'));
    }

    req.admin = {
      id: adminUser._id.toString(),
      role: adminUser.role,
    };
    req.user = {
      id: adminUser._id.toString(),
      role: adminUser.role,
      name: adminUser.name,
    };

    next();
  } catch {
    return next(new ApiError(401, 'Not authorized to access this route. Invalid token.'));
  }
});

/**
 * Protect routes restricted to suppliers.
 */
export const protectSupplier = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new ApiError(401, 'Not authorized to access this route. Missing token.'));
  }

  try {
    const decoded = verifyToken(token, 'access');

    if (decoded.role !== 'supplier') {
      return next(new ApiError(403, 'Forbidden. Supplier access required.'));
    }

    const supplier = await Supplier.findById(decoded.id);
    if (!supplier || !supplier.active) {
      return next(new ApiError(401, 'The supplier belonging to this token no longer exists or is inactive.'));
    }

    req.supplier = {
      id: supplier._id.toString(),
      phone: supplier.phone,
      name: supplier.supplierName,
      role: 'supplier',
    };
    req.user = {
      id: supplier._id.toString(),
      role: 'supplier',
      phone: supplier.phone,
      name: supplier.supplierName,
    };

    next();
  } catch {
    return next(new ApiError(401, 'Not authorized to access this route. Invalid token.'));
  }
});

/**
 * Protect routes restricted to customers (farmers).
 */
export const protectCustomer = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new ApiError(401, 'Not authorized to access this route. Missing customer token.'));
  }

  try {
    const decoded = verifyToken(token, 'access');

    if (decoded.role !== 'customer' && decoded.role !== 'farmer') {
      return next(new ApiError(403, 'Forbidden. Customer access required.'));
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new ApiError(401, 'The customer user belonging to this token no longer exists.'));
    }

    req.customer = {
      id: user._id.toString(),
      phone: user.phone,
      name: user.name,
      role: 'customer',
    };
    req.user = {
      id: user._id.toString(),
      role: 'customer',
      phone: user.phone,
      name: user.name,
    };

    next();
  } catch {
    return next(new ApiError(401, 'Not authorized to access this route. Invalid token.'));
  }
});

/**
 * Optional authentication: extracts and populates identity if a valid token is provided.
 */
export const optionalAuth = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = verifyToken(token, 'access');
      const role = decoded.role;

      if (role === 'admin' || role === 'super_admin') {
        const admin = await Admin.findById(decoded.id);
        if (admin && admin.active) {
          req.admin = { id: admin._id.toString(), role: admin.role };
          req.user = { id: admin._id.toString(), role: admin.role, name: admin.name };
        }
      } else if (role === 'supplier') {
        const supplier = await Supplier.findById(decoded.id);
        if (supplier && supplier.active) {
          req.supplier = {
            id: supplier._id.toString(),
            phone: supplier.phone,
            name: supplier.supplierName,
            role: 'supplier',
          };
          req.user = {
            id: supplier._id.toString(),
            role: 'supplier',
            phone: supplier.phone,
            name: supplier.supplierName,
          };
        }
      } else if (role === 'customer' || role === 'farmer') {
        const customer = await User.findById(decoded.id);
        if (customer) {
          req.customer = {
            id: customer._id.toString(),
            phone: customer.phone,
            name: customer.name,
            role: 'customer',
          };
          req.user = {
            id: customer._id.toString(),
            role: 'customer',
            phone: customer.phone,
            name: customer.name,
          };
        }
      }
    } catch {
      // Ignore token decode errors for optional auth
    }
  }

  next();
});

/**
 * Restricts access to specified roles.
 */
export const restrictTo = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const currentRole =
      req.admin?.role || req.supplier?.role || req.customer?.role || req.user?.role;
    if (!currentRole || !roles.includes(currentRole)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
};
