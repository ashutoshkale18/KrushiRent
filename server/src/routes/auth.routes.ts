import { Router } from 'express';
import { login, customerLogin, supplierLogin, refreshToken, sendOtp, verifyOtp } from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import {
  loginSchema,
  customerLoginSchema,
  supplierLoginSchema,
  refreshTokenSchema,
  sendOtpSchema,
  verifyOtpSchema,
} from '../validators/index.js';
import { authLimiter, publicFormLimiter } from '../middleware/rateLimiter.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();

// Admin Authentication (Only existing admins can log in; NO public admin registration)
router.post('/admin/login', authLimiter, validate(loginSchema), login);

// Strictly block any attempt at public admin registration
router.post('/admin/register', (_req, _res, next) => {
  next(new ApiError(403, 'Public admin registration is not permitted. Admin accounts must be created by a super_admin.'));
});

// Customer Authentication (Farmer/Customer instant phone login using existing JWT system)
router.post('/customer/login', authLimiter, validate(customerLoginSchema), customerLogin);

// Unified Supplier Authentication endpoint
router.post('/supplier/login', authLimiter, validate(supplierLoginSchema), supplierLogin);

// Silent JWT refresh endpoint (Admin, Supplier, Customer)
router.post('/refresh', authLimiter, validate(refreshTokenSchema), refreshToken);

// SMS OTP endpoints (Supplier registration & Farmer requests)
router.post('/otp/send', publicFormLimiter, validate(sendOtpSchema), sendOtp);
router.post('/otp/verify', publicFormLimiter, validate(verifyOtpSchema), verifyOtp);

export default router;
