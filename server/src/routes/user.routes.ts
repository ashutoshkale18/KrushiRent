import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.use(optionalAuth);

router.get('/favorites', userController.getFavorites);
router.post('/favorites/:equipmentId', userController.addFavorite);
router.delete('/favorites/:equipmentId', userController.removeFavorite);

export default router;
