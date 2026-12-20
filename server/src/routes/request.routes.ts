import { Router } from 'express';
import * as requestController from '../controllers/request.controller.js';
import { validate } from '../middleware/validate.js';
import { createEquipmentRequestSchema } from '../validators/index.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public route to submit a request
router.post('/', publicFormLimiter, validate(createEquipmentRequestSchema), requestController.createRequest);

// Admin routes
router.use(protectAdmin, restrictTo('admin', 'super_admin'));
router.get('/', requestController.getRequests);
router.patch('/:id', requestController.updateRequest);
router.patch('/:id/status', requestController.updateRequest);

export default router;
