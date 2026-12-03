import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { findShortestCampusRoute } from '../services/dijkstraService.ts';
import { Repository } from '../services/repository.ts';

export async function calculateShortestRoute(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const { startId, endId, accessibleOnly } = req.body ?? {};

    if (!startId || !endId) {
      res.status(400).json({ error: 'Please select both a starting location and destination.' });
      return;
    }

    const [locations, paths] = await Promise.all([
      Repository.getAllLocations(),
      Repository.getAllPaths(),
    ]);

    const routeResult = findShortestCampusRoute(
      locations,
      paths,
      String(startId),
      String(endId),
      Boolean(accessibleOnly),
    );

    if (routeResult.reachable && routeResult.startLocation && routeResult.endLocation) {
      await Repository.addNavigationHistory({
        userId: req.user?.userId,
        userName: req.user?.name ?? 'Guest Navigator',
        userEmail: req.user?.email ?? '',
        startLocationId: routeResult.startLocation.id,
        startLocationName: routeResult.startLocation.name,
        endLocationId: routeResult.endLocation.id,
        endLocationName: routeResult.endLocation.name,
        totalDistance: routeResult.totalDistance,
        estimatedTimeMinutes: routeResult.estimatedTimeMinutes,
        accessibleOnly: Boolean(accessibleOnly),
        pathNodes: routeResult.pathNodes.map((n) => n.name),
      });
    }

    res.json(routeResult);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to calculate shortest route.',
    });
  }
}

export async function getUserRouteHistory(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Sign in to view your saved navigation history.' });
      return;
    }
    const history = await Repository.getHistoryForUser(req.user.userId);
    res.json({ history });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load route history.',
    });
  }
}

export async function clearUserRouteHistory(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    await Repository.clearHistoryForUser(req.user.userId);
    res.json({ message: 'Saved navigation history cleared.' });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to clear route history.',
    });
  }
}

export async function getAdminNavigationHistory(
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const history = await Repository.getAllHistory();
    res.json({ history });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load campus navigation history.',
    });
  }
}

export async function getAdminDashboardStats(
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const stats = await Repository.getAdminStats();
    res.json({ stats });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch admin dashboard metrics.',
    });
  }
}
