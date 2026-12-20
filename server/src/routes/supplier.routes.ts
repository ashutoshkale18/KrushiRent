import { Router } from 'express';
import * as supplierController from '../controllers/supplier.controller.js';
import { validate } from '../middleware/validate.js';
import { createSupplierSchema, adminUpdateSupplierStatusSchema } from '../validators/index.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';

const router = Router();

// Public routes (typically farmers viewing a supplier profile)
router.get('/:id', supplierController.getSupplier);

// Admin routes
router.use(protectAdmin, restrictTo('admin', 'super_admin'));
router.get('/', supplierController.getSuppliers);
router.post('/', validate(createSupplierSchema), supplierController.createSupplier);
router.put('/:id', supplierController.updateSupplier); // Using partial updates so no strict schema for PUT
router.patch('/:id/status', validate(adminUpdateSupplierStatusSchema), supplierController.updateSupplierStatus);
router.delete('/:id', supplierController.deleteSupplier);

export default router;
