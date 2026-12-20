import { Router } from 'express';
import * as locationController from '../controllers/location.controller.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';

const router = Router();

// Public routes
router.get('/talukas', locationController.getTalukas);
router.get('/villages/:talukaId', locationController.getVillages);

// Admin routes
router.use(protectAdmin, restrictTo('admin', 'super_admin'));
router.get('/', locationController.getLocations);

export default router;
