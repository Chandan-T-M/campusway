import { Router } from 'express';
import {
  createPath,
  deletePath,
  getAllPaths,
  updatePath,
} from '../controllers/pathController.ts';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/', getAllPaths);
router.post('/', authenticateToken, requireAdmin, createPath);
router.put('/:id', authenticateToken, requireAdmin, updatePath);
router.delete('/:id', authenticateToken, requireAdmin, deletePath);

export default router;
