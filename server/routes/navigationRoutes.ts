import { Router } from 'express';
import {
  calculateShortestRoute,
  clearUserRouteHistory,
  getAdminDashboardStats,
  getAdminNavigationHistory,
  getUserRouteHistory,
} from '../controllers/navigationController.ts';
import { authenticateToken, optionalAuth, requireAdmin } from '../middleware/authMiddleware.ts';

const router = Router();

router.post('/route', optionalAuth, calculateShortestRoute);
router.get('/history', authenticateToken, getUserRouteHistory);
router.delete('/history', authenticateToken, clearUserRouteHistory);

router.get('/admin/history', authenticateToken, requireAdmin, getAdminNavigationHistory);
router.get('/admin/stats', authenticateToken, requireAdmin, getAdminDashboardStats);

export default router;
