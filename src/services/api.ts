import type {
  AdminStatsDTO,
  LocationDTO,
  NavigationHistoryDTO,
  NearbyFacility,
  PathDTO,
  ShortestRouteResponse,
  UserDTO,
  UserRole,
} from '../types/campus.ts';

const TOKEN_STORAGE_KEY = 'campusway_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export const ApiClient = {
  // Auth
  async register(payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    department: string;
  }): Promise<{ token: string; user: UserDTO }> {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: UserDTO }> {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getProfile(): Promise<{ user: UserDTO }> {
    return request('/api/auth/me');
  },

  // Locations
  async getLocations(params?: { q?: string; category?: string }): Promise<{ locations: LocationDTO[] }> {
    const query = new URLSearchParams();
    if (params?.q) query.set('q', params.q);
    if (params?.category && params.category !== 'All') query.set('category', params.category);
    const qs = query.toString();
    return request(`/api/locations${qs ? `?${qs}` : ''}`);
  },

  async getNearbyLocations(params: {
    lat: number;
    lng: number;
    radius?: number;
    excludeId?: string;
  }): Promise<{ nearby: NearbyFacility[] }> {
    const query = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      radius: String(params.radius ?? 300),
    });
    if (params.excludeId) query.set('excludeId', params.excludeId);
    return request(`/api/locations/nearby?${query.toString()}`);
  },

  async createLocation(
    payload: Omit<LocationDTO, 'id' | 'createdAt'>,
  ): Promise<{ location: LocationDTO }> {
    return request('/api/locations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateLocation(
    id: string,
    payload: Partial<Omit<LocationDTO, 'id' | 'createdAt'>>,
  ): Promise<{ location: LocationDTO }> {
    return request(`/api/locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteLocation(id: string): Promise<{ message: string }> {
    return request(`/api/locations/${id}`, {
      method: 'DELETE',
    });
  },

  // Pathways
  async getPaths(): Promise<{ paths: PathDTO[] }> {
    return request('/api/paths');
  },

  async createPath(payload: Omit<PathDTO, 'id' | 'createdAt'>): Promise<{ path: PathDTO }> {
    return request('/api/paths', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updatePath(
    id: string,
    payload: Partial<Omit<PathDTO, 'id' | 'createdAt'>>,
  ): Promise<{ path: PathDTO }> {
    return request(`/api/paths/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deletePath(id: string): Promise<{ message: string }> {
    return request(`/api/paths/${id}`, {
      method: 'DELETE',
    });
  },

  // Navigation & Shortest Path
  async findShortestRoute(payload: {
    startId: string;
    endId: string;
    accessibleOnly: boolean;
  }): Promise<ShortestRouteResponse> {
    return request('/api/navigation/route', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMyHistory(): Promise<{ history: NavigationHistoryDTO[] }> {
    return request('/api/navigation/history');
  },

  async clearMyHistory(): Promise<{ message: string }> {
    return request('/api/navigation/history', {
      method: 'DELETE',
    });
  },

  async getAdminHistory(): Promise<{ history: NavigationHistoryDTO[] }> {
    return request('/api/navigation/admin/history');
  },

  async getAdminStats(): Promise<{ stats: AdminStatsDTO }> {
    return request('/api/navigation/admin/stats');
  },

  async submitContact(payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<{ received: boolean; ticketId: string; message: string }> {
    return request('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
