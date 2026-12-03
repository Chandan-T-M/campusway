export type UserRole = 'student' | 'faculty' | 'visitor' | 'admin';

export type LocationCategory =
  | 'Gate'
  | 'Administration'
  | 'Academic'
  | 'Facility'
  | 'Recreation'
  | 'Parking';

export type PathwayType =
  | 'paved_walkway'
  | 'covered_corridor'
  | 'ramp_route'
  | 'stair_access';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  createdAt: string;
}

export interface LocationDTO {
  id: string;
  name: string;
  code: string;
  category: LocationCategory;
  description: string;
  coordinates: Coordinates;
  facilities: string[];
  isAccessible: boolean;
  openHours: string;
  floorCount: number;
  createdAt: string;
}

export interface PathDTO {
  id: string;
  fromLocation: string;
  toLocation: string;
  distance: number;
  isBidirectional: boolean;
  isAccessible: boolean;
  pathwayType: PathwayType;
  surfaceNote: string;
  createdAt: string;
}

export interface RouteStepInstruction {
  stepNumber: number;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  distance: number;
  cumulativeDistance: number;
  estimatedSeconds: number;
  direction: string;
  pathwayType: PathwayType;
  isAccessible: boolean;
  instruction: string;
}

export interface NearbyFacility {
  location: LocationDTO;
  straightLineDistance: number;
}

export interface GraphTraceSummary {
  totalNodes: number;
  totalEdges: number;
  visitedNodesCount: number;
  visitedOrder: string[];
  adjacencySummary: Array<{
    nodeName: string;
    neighbors: Array<{ name: string; distance: number; isAccessible: boolean }>;
  }>;
}

export interface ShortestRouteResponse {
  reachable: boolean;
  message?: string;
  accessibleFallbackAvailable?: boolean;
  startLocation?: LocationDTO;
  endLocation?: LocationDTO;
  totalDistance: number;
  estimatedTimeMinutes: number;
  accessibleOnly: boolean;
  isFullyAccessible: boolean;
  pathNodes: LocationDTO[];
  polyline: Array<[number, number]>;
  instructions: RouteStepInstruction[];
  nearbyFacilities: NearbyFacility[];
  graphTrace: GraphTraceSummary;
}

export interface NavigationHistoryDTO {
  id: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  startLocationId: string;
  startLocationName: string;
  endLocationId: string;
  endLocationName: string;
  totalDistance: number;
  estimatedTimeMinutes: number;
  accessibleOnly: boolean;
  pathNodes: string[];
  createdAt: string;
}

export interface AdminStatsDTO {
  totalLocations: number;
  totalPaths: number;
  totalUsers: number;
  totalNavigations: number;
  accessiblePathsCount: number;
  storageMode: 'mongodb' | 'local-store';
}
