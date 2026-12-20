import { Router } from 'express';
import * as adminUserController from '../controllers/admin-user.controller.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createAdminSchema, updateAdminSchema } from '../validators/index.js';

const router = Router();

// Only Super-Admin can manage other admin accounts
router.use(protectAdmin, restrictTo('super_admin'));

router.get('/', adminUserController.listAdmins);
router.post('/', validate(createAdminSchema), adminUserController.createAdmin);
router.patch('/:id', validate(updateAdminSchema), adminUserController.updateAdmin);
router.patch('/:id/deactivate', adminUserController.deactivateAdmin);
router.patch('/:id/activate', adminUserController.activateAdmin);
router.delete('/:id', adminUserController.deleteAdmin);

export default router;
