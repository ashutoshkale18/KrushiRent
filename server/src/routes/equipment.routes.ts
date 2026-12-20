import { Router } from 'express';
import * as equipmentController from '../controllers/equipment.controller.js';
import { validate } from '../middleware/validate.js';
import { createEquipmentSchema } from '../validators/index.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';

const router = Router();

// Admin routes that must precede /:id
router.get('/admin/all', protectAdmin, restrictTo('admin', 'super_admin'), equipmentController.getAdminEquipment);

// Public routes
router.get('/', equipmentController.getEquipment); // Search
router.get('/:id', equipmentController.getEquipmentById);

// Admin mutation routes
router.use(protectAdmin, restrictTo('admin', 'super_admin'));
router.post('/', validate(createEquipmentSchema), equipmentController.createEquipment);
router.put('/:id', equipmentController.updateEquipment);
router.delete('/:id', equipmentController.deleteEquipment);

export default router;
