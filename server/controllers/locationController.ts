import type { Request, Response } from 'express';
import type { LocationCategory } from '../../src/types/campus.ts';
import { findNearbyLocations } from '../services/dijkstraService.ts';
import { Repository } from '../services/repository.ts';

const VALID_CATEGORIES: LocationCategory[] = [
  'Gate',
  'Administration',
  'Academic',
  'Facility',
  'Recreation',
  'Parking',
];

export async function getAllLocations(req: Request, res: Response): Promise<void> {
  try {
    const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

    let locations = await Repository.getAllLocations();

    if (category && category !== 'All') {
      locations = locations.filter((loc) => loc.category === category);
    }

    if (search) {
      locations = locations.filter(
        (loc) =>
          loc.name.toLowerCase().includes(search) ||
          loc.code.toLowerCase().includes(search) ||
          loc.description.toLowerCase().includes(search) ||
          loc.facilities.some((f) => f.toLowerCase().includes(search)),
      );
    }

    res.json({ locations });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch campus locations.',
    });
  }
}

export async function getNearbyLocationsHandler(req: Request, res: Response): Promise<void> {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Number(req.query.radius ?? 300);
    const excludeId = typeof req.query.excludeId === 'string' ? req.query.excludeId : undefined;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
      return;
    }

    const locations = await Repository.getAllLocations();
    const nearby = findNearbyLocations(
      { lat, lng },
      locations,
      excludeId,
      Number.isFinite(radius) && radius > 0 ? radius : 300,
    );

    res.json({ nearby });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to compute nearby facilities.',
    });
  }
}

export async function getLocationById(req: Request, res: Response): Promise<void> {
  try {
    const location = await Repository.getLocationById(req.params.id);
    if (!location) {
      res.status(404).json({ error: 'Campus location not found.' });
      return;
    }
    res.json({ location });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch location details.',
    });
  }
}

export async function createLocation(req: Request, res: Response): Promise<void> {
  try {
    const {
      name,
      code,
      category,
      description,
      coordinates,
      facilities,
      isAccessible,
      openHours,
      floorCount,
    } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Location name must be at least 2 characters.' });
      return;
    }

    if (!VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Invalid location category.' });
      return;
    }

    const lat = Number(coordinates?.lat);
    const lng = Number(coordinates?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'Valid geographic latitude and longitude are required.' });
      return;
    }

    const existing = await Repository.getAllLocations();
    if (existing.some((l) => l.name.toLowerCase() === name.trim().toLowerCase())) {
      res.status(409).json({ error: 'A campus location with this name already exists.' });
      return;
    }

    const normalizedFacilities = Array.isArray(facilities)
      ? facilities.map((f) => String(f).trim()).filter(Boolean)
      : typeof facilities === 'string'
        ? facilities
            .split(',')
            .map((f) => f.trim())
            .filter(Boolean)
        : [];

    const created = await Repository.createLocation({
      name: name.trim(),
      code:
        typeof code === 'string' && code.trim()
          ? code.trim().toUpperCase()
          : name.trim().slice(0, 4).toUpperCase(),
      category,
      description:
        typeof description === 'string' && description.trim()
          ? description.trim()
          : `${name.trim()} campus building`,
      coordinates: { lat, lng },
      facilities: normalizedFacilities,
      isAccessible: Boolean(isAccessible ?? true),
      openHours:
        typeof openHours === 'string' && openHours.trim()
          ? openHours.trim()
          : '08:00 AM - 06:00 PM',
      floorCount: Number.isFinite(Number(floorCount)) ? Math.max(1, Number(floorCount)) : 1,
    });

    res.status(201).json({ location: created });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create campus location.',
    });
  }
}

export async function updateLocation(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id;
    const payload = req.body ?? {};
    const updates: Record<string, any> = {};

    if (typeof payload.name === 'string' && payload.name.trim().length >= 2) {
      updates.name = payload.name.trim();
    }
    if (typeof payload.code === 'string' && payload.code.trim()) {
      updates.code = payload.code.trim().toUpperCase();
    }
    if (payload.category && VALID_CATEGORIES.includes(payload.category)) {
      updates.category = payload.category;
    }
    if (typeof payload.description === 'string') {
      updates.description = payload.description.trim();
    }
    if (payload.coordinates) {
      const lat = Number(payload.coordinates.lat);
      const lng = Number(payload.coordinates.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        updates.coordinates = { lat, lng };
      }
    }
    if (payload.facilities !== undefined) {
      updates.facilities = Array.isArray(payload.facilities)
        ? payload.facilities.map((f: unknown) => String(f).trim()).filter(Boolean)
        : String(payload.facilities)
            .split(',')
            .map((f) => f.trim())
            .filter(Boolean);
    }
    if (typeof payload.isAccessible === 'boolean') {
      updates.isAccessible = payload.isAccessible;
    }
    if (typeof payload.openHours === 'string' && payload.openHours.trim()) {
      updates.openHours = payload.openHours.trim();
    }
    if (payload.floorCount !== undefined && Number.isFinite(Number(payload.floorCount))) {
      updates.floorCount = Math.max(1, Number(payload.floorCount));
    }

    const updated = await Repository.updateLocation(id, updates);
    if (!updated) {
      res.status(404).json({ error: 'Campus location not found.' });
      return;
    }
    res.json({ location: updated });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update campus location.',
    });
  }
}

export async function deleteLocation(req: Request, res: Response): Promise<void> {
  try {
    const deleted = await Repository.deleteLocation(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Campus location not found.' });
      return;
    }
    res.json({ message: 'Campus location and connected pathways removed successfully.' });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete location.',
    });
  }
}
