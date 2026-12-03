import type { Request, Response } from 'express';
import type { PathwayType } from '../../src/types/campus.ts';
import { Repository } from '../services/repository.ts';

const VALID_PATH_TYPES: PathwayType[] = [
  'paved_walkway',
  'covered_corridor',
  'ramp_route',
  'stair_access',
];

export async function getAllPaths(_req: Request, res: Response): Promise<void> {
  try {
    const paths = await Repository.getAllPaths();
    res.json({ paths });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load campus pathways.',
    });
  }
}

export async function createPath(req: Request, res: Response): Promise<void> {
  try {
    const {
      fromLocation,
      toLocation,
      distance,
      isBidirectional,
      isAccessible,
      pathwayType,
      surfaceNote,
    } = req.body ?? {};

    if (!fromLocation || !toLocation) {
      res.status(400).json({ error: 'Both origin and destination locations are required.' });
      return;
    }

    if (fromLocation === toLocation) {
      res.status(400).json({ error: 'Origin and destination cannot be the same building.' });
      return;
    }

    const numericDistance = Number(distance);
    if (!Number.isFinite(numericDistance) || numericDistance < 1) {
      res.status(400).json({ error: 'Distance must be a positive number in meters.' });
      return;
    }

    const [fromLoc, toLoc] = await Promise.all([
      Repository.getLocationById(fromLocation),
      Repository.getLocationById(toLocation),
    ]);

    if (!fromLoc || !toLoc) {
      res.status(404).json({ error: 'One or both selected locations do not exist.' });
      return;
    }

    const chosenType: PathwayType = VALID_PATH_TYPES.includes(pathwayType)
      ? pathwayType
      : 'paved_walkway';

    const created = await Repository.createPath({
      fromLocation,
      toLocation,
      distance: Math.round(numericDistance),
      isBidirectional: isBidirectional !== false,
      isAccessible: Boolean(isAccessible ?? chosenType !== 'stair_access'),
      pathwayType: chosenType,
      surfaceNote:
        typeof surfaceNote === 'string' && surfaceNote.trim()
          ? surfaceNote.trim()
          : 'Pedestrian campus walkway',
    });

    res.status(201).json({ path: created });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create campus pathway.',
    });
  }
}

export async function updatePath(req: Request, res: Response): Promise<void> {
  try {
    const payload = req.body ?? {};
    const updates: Record<string, any> = {};

    if (payload.distance !== undefined) {
      const dist = Number(payload.distance);
      if (!Number.isFinite(dist) || dist < 1) {
        res.status(400).json({ error: 'Distance must be at least 1 meter.' });
        return;
      }
      updates.distance = Math.round(dist);
    }

    if (typeof payload.isBidirectional === 'boolean') {
      updates.isBidirectional = payload.isBidirectional;
    }
    if (typeof payload.isAccessible === 'boolean') {
      updates.isAccessible = payload.isAccessible;
    }
    if (payload.pathwayType && VALID_PATH_TYPES.includes(payload.pathwayType)) {
      updates.pathwayType = payload.pathwayType;
    }
    if (typeof payload.surfaceNote === 'string') {
      updates.surfaceNote = payload.surfaceNote.trim();
    }

    const updated = await Repository.updatePath(req.params.id, updates);
    if (!updated) {
      res.status(404).json({ error: 'Pathway not found.' });
      return;
    }

    res.json({ path: updated });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update pathway.',
    });
  }
}

export async function deletePath(req: Request, res: Response): Promise<void> {
  try {
    const deleted = await Repository.deletePath(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Pathway not found.' });
      return;
    }
    res.json({ message: 'Pathway deleted successfully.' });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete pathway.',
    });
  }
}
