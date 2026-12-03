import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AdminStatsDTO,
  LocationDTO,
  NavigationHistoryDTO,
  PathDTO,
  UserDTO,
  UserRole,
} from '../../src/types/campus.ts';
import { isMongoConnected } from '../config/db.ts';
import { LocationModel } from '../models/Location.ts';
import { NavigationHistoryModel } from '../models/NavigationHistory.ts';
import { PathModel } from '../models/Path.ts';
import { UserModel } from '../models/User.ts';
import { SEED_LOCATIONS, SEED_PATHS } from '../seed/campusSeedData.ts';

interface StoredUser extends UserDTO {
  passwordHash: string;
}

interface LocalDatabaseSchema {
  users: StoredUser[];
  locations: LocationDTO[];
  paths: PathDTO[];
  history: NavigationHistoryDTO[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'campus_db.json');

let memoryStore: LocalDatabaseSchema | null = null;

function generateId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function loadLocalStore(): LocalDatabaseSchema {
  if (memoryStore) return memoryStore;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      memoryStore = JSON.parse(raw) as LocalDatabaseSchema;
      return memoryStore;
    } catch {
      // Corrupted JSON falls back to clean seed
    }
  }

  memoryStore = {
    users: [],
    locations: [],
    paths: [],
    history: [],
  };
  return memoryStore;
}

function saveLocalStore(store: LocalDatabaseSchema): void {
  memoryStore = store;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function toLocationDTO(doc: Record<string, any>): LocationDTO {
  return {
    id: String(doc._id ?? doc.id),
    name: doc.name,
    code: doc.code,
    category: doc.category,
    description: doc.description,
    coordinates: {
      lat: Number(doc.coordinates.lat),
      lng: Number(doc.coordinates.lng),
    },
    facilities: Array.isArray(doc.facilities) ? doc.facilities : [],
    isAccessible: Boolean(doc.isAccessible),
    openHours: doc.openHours ?? '08:00 AM - 06:00 PM',
    floorCount: Number(doc.floorCount ?? 1),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

function toPathDTO(doc: Record<string, any>): PathDTO {
  return {
    id: String(doc._id ?? doc.id),
    fromLocation: String(doc.fromLocation),
    toLocation: String(doc.toLocation),
    distance: Number(doc.distance),
    isBidirectional: Boolean(doc.isBidirectional),
    isAccessible: Boolean(doc.isAccessible),
    pathwayType: doc.pathwayType ?? 'paved_walkway',
    surfaceNote: doc.surfaceNote ?? '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

function toHistoryDTO(doc: Record<string, any>): NavigationHistoryDTO {
  return {
    id: String(doc._id ?? doc.id),
    userId: doc.userId ? String(doc.userId) : undefined,
    userName: doc.userName ?? 'Campus Visitor',
    userEmail: doc.userEmail ?? '',
    startLocationId: String(doc.startLocationId),
    startLocationName: doc.startLocationName,
    endLocationId: String(doc.endLocationId),
    endLocationName: doc.endLocationName,
    totalDistance: Number(doc.totalDistance),
    estimatedTimeMinutes: Number(doc.estimatedTimeMinutes),
    accessibleOnly: Boolean(doc.accessibleOnly),
    pathNodes: Array.isArray(doc.pathNodes) ? doc.pathNodes : [],
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const studentPasswordHash = await bcrypt.hash('Student@123', 10);

  if (isMongoConnected()) {
    const locCount = await LocationModel.countDocuments();
    if (locCount === 0) {
      const keyToId = new Map<string, string>();
      for (const loc of SEED_LOCATIONS) {
        const created = await LocationModel.create({
          name: loc.name,
          code: loc.code,
          category: loc.category,
          description: loc.description,
          coordinates: loc.coordinates,
          facilities: loc.facilities,
          isAccessible: loc.isAccessible,
          openHours: loc.openHours,
          floorCount: loc.floorCount,
        });
        keyToId.set(loc.key, String(created._id));
      }

      for (const edge of SEED_PATHS) {
        const fromId = keyToId.get(edge.fromKey);
        const toId = keyToId.get(edge.toKey);
        if (fromId && toId) {
          await PathModel.create({
            fromLocation: fromId,
            toLocation: toId,
            distance: edge.distance,
            isBidirectional: edge.isBidirectional,
            isAccessible: edge.isAccessible,
            pathwayType: edge.pathwayType,
            surfaceNote: edge.surfaceNote,
          });
        }
      }
      console.info('[Seed] MongoDB seeded with 10 campus locations and 18 weighted paths.');
    }

    const userCount = await UserModel.countDocuments();
    if (userCount === 0) {
      await UserModel.create([
        {
          name: 'Dr. Kavita Rao (Campus Admin)',
          email: 'admin@campusway.edu',
          password: adminPasswordHash,
          role: 'admin',
          department: 'PESITM Campus Operations',
        },
        {
          name: 'Aarav Sharma',
          email: 'student@campusway.edu',
          password: studentPasswordHash,
          role: 'student',
          department: 'Computer Science & Engineering (CSE)',
        },
      ]);
      console.info('[Seed] MongoDB seeded with default Admin and Student accounts.');
    }
    return;
  }

  // Local store fallback
  const store = loadLocalStore();
  let changed = false;

  const hasPesitmCoords = store.locations.some(
    (l) => Math.abs(l.coordinates.lat - 13.961) < 0.05 && Math.abs(l.coordinates.lng - 75.509) < 0.05,
  );

  if (store.locations.length === 0 || !hasPesitmCoords) {
    const now = new Date().toISOString();
    const keyToId = new Map<string, string>();

    store.locations = SEED_LOCATIONS.map((loc) => {
      const id = generateId();
      keyToId.set(loc.key, id);
      return {
        id,
        name: loc.name,
        code: loc.code,
        category: loc.category,
        description: loc.description,
        coordinates: loc.coordinates,
        facilities: loc.facilities,
        isAccessible: loc.isAccessible,
        openHours: loc.openHours,
        floorCount: loc.floorCount,
        createdAt: now,
      };
    });

    store.paths = SEED_PATHS.map((edge) => ({
      id: generateId(),
      fromLocation: keyToId.get(edge.fromKey)!,
      toLocation: keyToId.get(edge.toKey)!,
      distance: edge.distance,
      isBidirectional: edge.isBidirectional,
      isAccessible: edge.isAccessible,
      pathwayType: edge.pathwayType,
      surfaceNote: edge.surfaceNote,
      createdAt: now,
    }));
    store.history = [];
    changed = true;
  }

  if (store.users.length === 0) {
    const now = new Date().toISOString();
    store.users = [
      {
        id: generateId(),
        name: 'Dr. Kavita Rao (Campus Admin)',
        email: 'admin@campusway.edu',
        passwordHash: adminPasswordHash,
        role: 'admin',
        department: 'PESITM Campus Operations',
        createdAt: now,
      },
      {
        id: generateId(),
        name: 'Aarav Sharma',
        email: 'student@campusway.edu',
        passwordHash: studentPasswordHash,
        role: 'student',
        department: 'Computer Science & Engineering (CSE)',
        createdAt: now,
      },
    ];
    changed = true;
  }

  if (changed) {
    saveLocalStore(store);
    console.info('[Seed] Local persistent store seeded with PESITM Shivamogga campus locations, paths, and accounts.');
  }
}

export const Repository = {
  // ---- USERS ----
  async findUserByEmail(email: string): Promise<(UserDTO & { passwordHash: string }) | null> {
    const normalized = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      if (!doc) return null;
      return {
        id: String(doc._id),
        name: doc.name,
        email: doc.email,
        role: doc.role,
        department: doc.department,
        passwordHash: doc.password,
        createdAt: new Date(doc.createdAt).toISOString(),
      };
    }

    const store = loadLocalStore();
    const user = store.users.find((u) => u.email.toLowerCase() === normalized);
    return user ? { ...user } : null;
  },

  async findUserById(id: string): Promise<UserDTO | null> {
    if (isMongoConnected()) {
      const doc = await UserModel.findById(id).lean();
      if (!doc) return null;
      return {
        id: String(doc._id),
        name: doc.name,
        email: doc.email,
        role: doc.role,
        department: doc.department,
        createdAt: new Date(doc.createdAt).toISOString(),
      };
    }

    const store = loadLocalStore();
    const user = store.users.find((u) => u.id === id);
    if (!user) return null;
    const { passwordHash: _, ...dto } = user;
    return dto;
  },

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    department: string;
  }): Promise<UserDTO> {
    const normalized = input.email.trim().toLowerCase();
    if (isMongoConnected()) {
      const created = await UserModel.create({
        name: input.name.trim(),
        email: normalized,
        password: input.passwordHash,
        role: input.role,
        department: input.department.trim() || 'General Campus',
      });
      return {
        id: String(created._id),
        name: created.name,
        email: created.email,
        role: created.role,
        department: created.department,
        createdAt: created.createdAt.toISOString(),
      };
    }

    const store = loadLocalStore();
    const newUser: StoredUser = {
      id: generateId(),
      name: input.name.trim(),
      email: normalized,
      passwordHash: input.passwordHash,
      role: input.role,
      department: input.department.trim() || 'General Campus',
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveLocalStore(store);
    const { passwordHash: _, ...dto } = newUser;
    return dto;
  },

  // ---- LOCATIONS ----
  async getAllLocations(): Promise<LocationDTO[]> {
    if (isMongoConnected()) {
      const docs = await LocationModel.find().sort({ name: 1 }).lean();
      return docs.map(toLocationDTO);
    }
    const store = loadLocalStore();
    return [...store.locations].sort((a, b) => a.name.localeCompare(b.name));
  },

  async getLocationById(id: string): Promise<LocationDTO | null> {
    if (isMongoConnected()) {
      const doc = await LocationModel.findById(id).lean();
      return doc ? toLocationDTO(doc) : null;
    }
    const store = loadLocalStore();
    return store.locations.find((l) => l.id === id) ?? null;
  },

  async createLocation(input: Omit<LocationDTO, 'id' | 'createdAt'>): Promise<LocationDTO> {
    if (isMongoConnected()) {
      const created = await LocationModel.create(input);
      return toLocationDTO(created.toObject());
    }
    const store = loadLocalStore();
    const created: LocationDTO = {
      ...input,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    store.locations.push(created);
    saveLocalStore(store);
    return created;
  },

  async updateLocation(
    id: string,
    input: Partial<Omit<LocationDTO, 'id' | 'createdAt'>>,
  ): Promise<LocationDTO | null> {
    if (isMongoConnected()) {
      const updated = await LocationModel.findByIdAndUpdate(id, input, {
        new: true,
        runValidators: true,
      }).lean();
      return updated ? toLocationDTO(updated) : null;
    }

    const store = loadLocalStore();
    const idx = store.locations.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    store.locations[idx] = {
      ...store.locations[idx],
      ...input,
      coordinates: input.coordinates ?? store.locations[idx].coordinates,
    };
    saveLocalStore(store);
    return store.locations[idx];
  },

  async deleteLocation(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const deleted = await LocationModel.findByIdAndDelete(id);
      if (!deleted) return false;
      await PathModel.deleteMany({
        $or: [{ fromLocation: id }, { toLocation: id }],
      });
      return true;
    }

    const store = loadLocalStore();
    const before = store.locations.length;
    store.locations = store.locations.filter((l) => l.id !== id);
    if (store.locations.length === before) return false;
    store.paths = store.paths.filter(
      (p) => p.fromLocation !== id && p.toLocation !== id,
    );
    saveLocalStore(store);
    return true;
  },

  // ---- PATHS ----
  async getAllPaths(): Promise<PathDTO[]> {
    if (isMongoConnected()) {
      const docs = await PathModel.find().lean();
      return docs.map(toPathDTO);
    }
    const store = loadLocalStore();
    return [...store.paths];
  },

  async createPath(input: Omit<PathDTO, 'id' | 'createdAt'>): Promise<PathDTO> {
    if (isMongoConnected()) {
      const created = await PathModel.create(input);
      return toPathDTO(created.toObject());
    }
    const store = loadLocalStore();
    const created: PathDTO = {
      ...input,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    store.paths.push(created);
    saveLocalStore(store);
    return created;
  },

  async updatePath(
    id: string,
    input: Partial<Omit<PathDTO, 'id' | 'createdAt'>>,
  ): Promise<PathDTO | null> {
    if (isMongoConnected()) {
      const updated = await PathModel.findByIdAndUpdate(id, input, {
        new: true,
        runValidators: true,
      }).lean();
      return updated ? toPathDTO(updated) : null;
    }

    const store = loadLocalStore();
    const idx = store.paths.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.paths[idx] = { ...store.paths[idx], ...input };
    saveLocalStore(store);
    return store.paths[idx];
  },

  async deletePath(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const deleted = await PathModel.findByIdAndDelete(id);
      return Boolean(deleted);
    }
    const store = loadLocalStore();
    const before = store.paths.length;
    store.paths = store.paths.filter((p) => p.id !== id);
    if (store.paths.length === before) return false;
    saveLocalStore(store);
    return true;
  },

  // ---- NAVIGATION HISTORY ----
  async addNavigationHistory(
    entry: Omit<NavigationHistoryDTO, 'id' | 'createdAt'>,
  ): Promise<NavigationHistoryDTO> {
    if (isMongoConnected()) {
      const created = await NavigationHistoryModel.create({
        ...entry,
        userId: entry.userId || null,
      });
      return toHistoryDTO(created.toObject());
    }
    const store = loadLocalStore();
    const created: NavigationHistoryDTO = {
      ...entry,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    store.history.unshift(created);
    if (store.history.length > 250) {
      store.history = store.history.slice(0, 250);
    }
    saveLocalStore(store);
    return created;
  },

  async getHistoryForUser(userId: string): Promise<NavigationHistoryDTO[]> {
    if (isMongoConnected()) {
      const docs = await NavigationHistoryModel.find({ userId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      return docs.map(toHistoryDTO);
    }
    const store = loadLocalStore();
    return store.history.filter((h) => h.userId === userId).slice(0, 50);
  },

  async clearHistoryForUser(userId: string): Promise<void> {
    if (isMongoConnected()) {
      await NavigationHistoryModel.deleteMany({ userId });
      return;
    }
    const store = loadLocalStore();
    store.history = store.history.filter((h) => h.userId !== userId);
    saveLocalStore(store);
  },

  async getAllHistory(): Promise<NavigationHistoryDTO[]> {
    if (isMongoConnected()) {
      const docs = await NavigationHistoryModel.find()
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      return docs.map(toHistoryDTO);
    }
    const store = loadLocalStore();
    return store.history.slice(0, 100);
  },

  async getAdminStats(): Promise<AdminStatsDTO> {
    if (isMongoConnected()) {
      const [totalLocations, totalPaths, totalUsers, totalNavigations, accessiblePathsCount] =
        await Promise.all([
          LocationModel.countDocuments(),
          PathModel.countDocuments(),
          UserModel.countDocuments(),
          NavigationHistoryModel.countDocuments(),
          PathModel.countDocuments({ isAccessible: true }),
        ]);
      return {
        totalLocations,
        totalPaths,
        totalUsers,
        totalNavigations,
        accessiblePathsCount,
        storageMode: 'mongodb',
      };
    }

    const store = loadLocalStore();
    return {
      totalLocations: store.locations.length,
      totalPaths: store.paths.length,
      totalUsers: store.users.length,
      totalNavigations: store.history.length,
      accessiblePathsCount: store.paths.filter((p) => p.isAccessible).length,
      storageMode: 'local-store',
    };
  },
};
