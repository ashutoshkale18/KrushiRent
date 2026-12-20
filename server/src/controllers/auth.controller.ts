import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import * as authService from '../services/auth.service.js';
import * as supplierPanelService from '../services/supplier-panel.service.js';
import * as otpService from '../services/otp.service.js';

export const login = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.loginAdmin(req.body);
  sendResponse(res, 200, result, 'Login successful');
});

export const customerLogin = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.loginCustomer(req.body);
  sendResponse(res, 200, result, 'Customer login successful');
});

export const supplierLogin = catchAsync(async (req: Request, res: Response) => {
  const { phone, password } = req.body;
  const result = await supplierPanelService.loginSupplier(phone, password);
  sendResponse(res, 200, result, 'Supplier login successful');
});

export const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const tokens = await authService.refreshAuthTokens(req.body.refreshToken);
  sendResponse(res, 200, tokens, 'Token refreshed successfully');
});

export const sendOtp = catchAsync(async (req: Request, res: Response) => {
  const result = await otpService.sendOtp(req.body.phone, req.body.purpose);
  sendResponse(res, 200, result, 'OTP sent successfully');
});

export const verifyOtp = catchAsync(async (req: Request, res: Response) => {
  const result = await otpService.verifyOtp(req.body.phone, req.body.code, req.body.purpose);
  sendResponse(res, 200, result, 'Mobile number verified successfully');
});
