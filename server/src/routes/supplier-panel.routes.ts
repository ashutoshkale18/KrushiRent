import { Router } from 'express';
import * as supplierPanelController from '../controllers/supplier-panel.controller.js';
import * as dealController from '../controllers/deal.controller.js';
import { validate } from '../middleware/validate.js';
import { protectSupplier } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import {
  supplierLoginSchema,
  supplierRegisterSchema,
  updateSupplierProfileSchema,
  dealActionSchema,
} from '../validators/index.js';

const router = Router();

// Public Supplier Auth
router.post('/login', authLimiter, validate(supplierLoginSchema), supplierPanelController.login);
router.post('/register', authLimiter, validate(supplierRegisterSchema), supplierPanelController.register);

// Protected Supplier Routes
router.use(protectSupplier);

// Profile
router.get('/profile', supplierPanelController.getProfile);
router.put('/profile', validate(updateSupplierProfileSchema), supplierPanelController.updateProfile);
router.patch('/profile', validate(updateSupplierProfileSchema), supplierPanelController.updateProfile);

// Equipment Management
router.get('/equipment', supplierPanelController.getEquipment);
router.post('/equipment', supplierPanelController.createEquipment);
router.get('/equipment/:id', supplierPanelController.getSingleEquipment);
router.put('/equipment/:id', supplierPanelController.updateEquipment);
router.delete('/equipment/:id', supplierPanelController.deleteEquipment);
router.patch('/equipment/:id/availability', supplierPanelController.toggleAvailability);
router.patch('/equipment/:id/blockouts', supplierPanelController.updateBlockouts);

// Deals / Requests & Transactions Workflow
router.get('/deals', dealController.getSupplierDeals);
router.get('/requests', dealController.getSupplierDeals);
router.get('/transactions', dealController.getSupplierDeals);
router.patch('/deals/:id/confirm', validate(dealActionSchema), dealController.confirmDeal);
router.patch('/deals/:id/reject', validate(dealActionSchema), dealController.rejectDeal);
router.patch('/deals/:id/complete', validate(dealActionSchema), dealController.completeDeal);

// Analytics
router.get('/analytics', supplierPanelController.getAnalytics);

export default router;
