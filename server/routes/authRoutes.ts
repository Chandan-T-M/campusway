import { Router } from 'express';
import { getProfile, loginUser, registerUser } from '../controllers/authController.ts';
import { authenticateToken } from '../middleware/authMiddleware.ts';

const router = Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', authenticateToken, getProfile);

export default router;
