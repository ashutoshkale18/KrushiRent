import { Router } from 'express';
import * as categoryController from '../controllers/category.controller.js';
import { validate } from '../middleware/validate.js';
import { createCategorySchema, updateCategorySchema } from '../validators/index.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';

const router = Router();

// Public routes
router.get('/', categoryController.getCategories);

// Admin routes
router.use(protectAdmin, restrictTo('admin', 'super_admin'));
router.post('/', validate(createCategorySchema), categoryController.createCategory);
router.put('/:id', validate(updateCategorySchema), categoryController.updateCategory);
router.delete('/:id', categoryController.deleteCategory);

export default router;
