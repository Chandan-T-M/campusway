import { Router } from 'express';
import {
  createLocation,
  deleteLocation,
  getAllLocations,
  getLocationById,
  getNearbyLocationsHandler,
  updateLocation,
} from '../controllers/locationController.ts';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/', getAllLocations);
router.get('/nearby', getNearbyLocationsHandler);
router.get('/:id', getLocationById);

router.post('/', authenticateToken, requireAdmin, createLocation);
router.put('/:id', authenticateToken, requireAdmin, updateLocation);
router.delete('/:id', authenticateToken, requireAdmin, deleteLocation);

export default router;
