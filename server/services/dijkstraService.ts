import type {
  Coordinates,
  GraphTraceSummary,
  LocationDTO,
  NearbyFacility,
  PathDTO,
  PathwayType,
  RouteStepInstruction,
  ShortestRouteResponse,
} from '../../src/types/campus.ts';

interface HeapItem<T> {
  node: T;
  priority: number;
}

/**
 * Binary Min-Heap Priority Queue for O((V + E) log V) Dijkstra shortest-path extraction.
 */
export class MinPriorityQueue<T> {
  private heap: Array<HeapItem<T>> = [];

  get size(): number {
    return this.heap.length;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  enqueue(node: T, priority: number): void {
    this.heap.push({ node, priority });
    this.bubbleUp(this.heap.length - 1);
  }

  dequeue(): HeapItem<T> | undefined {
    if (this.heap.length === 0) return undefined;
    const min = this.heap[0];
    const end = this.heap.pop();
    if (this.heap.length > 0 && end) {
      this.heap[0] = end;
      this.sinkDown(0);
    }
    return min;
  }

  private bubbleUp(index: number): void {
    const element = this.heap[index];
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      const parent = this.heap[parentIndex];
      if (element.priority >= parent.priority) break;
      this.heap[parentIndex] = element;
      this.heap[index] = parent;
      index = parentIndex;
    }
  }

  private sinkDown(index: number): void {
    const length = this.heap.length;
    const element = this.heap[index];
    while (true) {
      const leftIdx = 2 * index + 1;
      const rightIdx = 2 * index + 2;
      let swapIdx = -1;

      if (leftIdx < length && this.heap[leftIdx].priority < element.priority) {
        swapIdx = leftIdx;
      }

      if (
        rightIdx < length &&
        this.heap[rightIdx].priority <
          (swapIdx === -1 ? element.priority : this.heap[leftIdx].priority)
      ) {
        swapIdx = rightIdx;
      }

      if (swapIdx === -1) break;
      this.heap[index] = this.heap[swapIdx];
      this.heap[swapIdx] = element;
      index = swapIdx;
    }
  }
}

export interface GraphEdge {
  to: string;
  weight: number;
  isAccessible: boolean;
  pathwayType: PathwayType;
  surfaceNote: string;
}

/**
 * Weighted Directed/Undirected Campus Graph backed by an Adjacency List.
 */
export class CampusGraph {
  private adjacencyList: Map<string, GraphEdge[]> = new Map();
  private nodeMap: Map<string, LocationDTO> = new Map();

  constructor(locations: LocationDTO[], paths: PathDTO[], accessibleOnly = false) {
    for (const loc of locations) {
      this.nodeMap.set(loc.id, loc);
      this.adjacencyList.set(loc.id, []);
    }

    for (const path of paths) {
      if (accessibleOnly && !path.isAccessible) {
        continue;
      }
      if (!this.nodeMap.has(path.fromLocation) || !this.nodeMap.has(path.toLocation)) {
        continue;
      }

      this.addDirectedEdge(path.fromLocation, {
        to: path.toLocation,
        weight: path.distance,
        isAccessible: path.isAccessible,
        pathwayType: path.pathwayType,
        surfaceNote: path.surfaceNote,
      });

      if (path.isBidirectional) {
        this.addDirectedEdge(path.toLocation, {
          to: path.fromLocation,
          weight: path.distance,
          isAccessible: path.isAccessible,
          pathwayType: path.pathwayType,
          surfaceNote: path.surfaceNote,
        });
      }
    }
  }

  private addDirectedEdge(fromId: string, edge: GraphEdge): void {
    const list = this.adjacencyList.get(fromId);
    if (list) {
      list.push(edge);
    }
  }

  getNeighbors(nodeId: string): GraphEdge[] {
    return this.adjacencyList.get(nodeId) ?? [];
  }

  getNode(nodeId: string): LocationDTO | undefined {
    return this.nodeMap.get(nodeId);
  }

  getEdgeCount(): number {
    let count = 0;
    for (const edges of this.adjacencyList.values()) {
      count += edges.length;
    }
    return count;
  }

  getNodeCount(): number {
    return this.nodeMap.size;
  }
}

/**
 * Calculates Haversine surface distance in meters between two geographic coordinates.
 */
export function haversineDistanceMeters(a: Coordinates, b: Coordinates): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

/**
 * Calculates compass bearing label (North, Northeast, etc.) from coordinate A to coordinate B.
 */
export function calculateCompassDirection(from: Coordinates, to: Coordinates): string {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;

  const directions = [
    'North',
    'Northeast',
    'East',
    'Southeast',
    'South',
    'Southwest',
    'West',
    'Northwest',
  ];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

function formatPathwayLabel(pathwayType: PathwayType): string {
  switch (pathwayType) {
    case 'covered_corridor':
      return 'covered walkway';
    case 'ramp_route':
      return 'step-free accessible ramp';
    case 'stair_access':
      return 'staircase shortcut';
    case 'paved_walkway':
    default:
      return 'paved pedestrian path';
  }
}

export function findNearbyLocations(
  reference: Coordinates,
  locations: LocationDTO[],
  excludeId?: string,
  maxRadiusMeters = 350,
): NearbyFacility[] {
  return locations
    .filter((loc) => loc.id !== excludeId)
    .map((loc) => ({
      location: loc,
      straightLineDistance: haversineDistanceMeters(reference, loc.coordinates),
    }))
    .filter((item) => item.straightLineDistance <= maxRadiusMeters)
    .sort((a, b) => a.straightLineDistance - b.straightLineDistance);
}

function runDijkstra(
  graph: CampusGraph,
  startId: string,
  endId: string,
): {
  found: boolean;
  totalDistance: number;
  nodeIds: string[];
  edgesUsed: GraphEdge[];
  visitedOrder: string[];
} {
  const distances = new Map<string, number>();
  const previousNode = new Map<string, string | null>();
  const previousEdge = new Map<string, GraphEdge | null>();
  const visited = new Set<string>();
  const visitedOrder: string[] = [];
  const pq = new MinPriorityQueue<string>();

  distances.set(startId, 0);
  previousNode.set(startId, null);
  previousEdge.set(startId, null);
  pq.enqueue(startId, 0);

  while (!pq.isEmpty()) {
    const current = pq.dequeue();
    if (!current) break;

    const currentId = current.node;
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const loc = graph.getNode(currentId);
    if (loc) {
      visitedOrder.push(loc.name);
    }

    if (currentId === endId) {
      break;
    }

    const currentDist = distances.get(currentId) ?? Infinity;
    for (const edge of graph.getNeighbors(currentId)) {
      if (visited.has(edge.to)) continue;
      const candidateDistance = currentDist + edge.weight;
      const knownDistance = distances.get(edge.to) ?? Infinity;

      if (candidateDistance < knownDistance) {
        distances.set(edge.to, candidateDistance);
        previousNode.set(edge.to, currentId);
        previousEdge.set(edge.to, edge);
        pq.enqueue(edge.to, candidateDistance);
      }
    }
  }

  const finalDistance = distances.get(endId);
  if (finalDistance === undefined || !Number.isFinite(finalDistance)) {
    return {
      found: false,
      totalDistance: 0,
      nodeIds: [],
      edgesUsed: [],
      visitedOrder,
    };
  }

  const nodeIds: string[] = [];
  const edgesUsed: GraphEdge[] = [];
  let cursor: string | null = endId;

  while (cursor !== null) {
    nodeIds.unshift(cursor);
    const edge = previousEdge.get(cursor) ?? null;
    if (edge) {
      edgesUsed.unshift(edge);
    }
    cursor = previousNode.get(cursor) ?? null;
  }

  return {
    found: true,
    totalDistance: Math.round(finalDistance),
    nodeIds,
    edgesUsed,
    visitedOrder,
  };
}

export function findShortestCampusRoute(
  locations: LocationDTO[],
  paths: PathDTO[],
  startId: string,
  endId: string,
  accessibleOnly = false,
): ShortestRouteResponse {
  const startLocation = locations.find((l) => l.id === startId);
  const endLocation = locations.find((l) => l.id === endId);

  if (!startLocation || !endLocation) {
    return {
      reachable: false,
      message: 'Selected starting point or destination was not found on campus.',
      totalDistance: 0,
      estimatedTimeMinutes: 0,
      accessibleOnly,
      isFullyAccessible: false,
      pathNodes: [],
      polyline: [],
      instructions: [],
      nearbyFacilities: [],
      graphTrace: {
        totalNodes: locations.length,
        totalEdges: paths.length,
        visitedNodesCount: 0,
        visitedOrder: [],
        adjacencySummary: [],
      },
    };
  }

  if (startId === endId) {
    return {
      reachable: true,
      startLocation,
      endLocation,
      totalDistance: 0,
      estimatedTimeMinutes: 0,
      accessibleOnly,
      isFullyAccessible: startLocation.isAccessible,
      pathNodes: [startLocation],
      polyline: [[startLocation.coordinates.lat, startLocation.coordinates.lng]],
      instructions: [
        {
          stepNumber: 1,
          fromId: startLocation.id,
          fromName: startLocation.name,
          toId: endLocation.id,
          toName: endLocation.name,
          distance: 0,
          cumulativeDistance: 0,
          estimatedSeconds: 0,
          direction: 'Here',
          pathwayType: 'paved_walkway',
          isAccessible: startLocation.isAccessible,
          instruction: `You are already at ${startLocation.name}.`,
        },
      ],
      nearbyFacilities: findNearbyLocations(endLocation.coordinates, locations, endLocation.id, 300),
      graphTrace: {
        totalNodes: locations.length,
        totalEdges: paths.length,
        visitedNodesCount: 1,
        visitedOrder: [startLocation.name],
        adjacencySummary: [],
      },
    };
  }

  const graph = new CampusGraph(locations, paths, accessibleOnly);
  const result = runDijkstra(graph, startId, endId);

  const buildAdjacencySummary = (nodeIds: string[]) =>
    nodeIds.map((id) => {
      const node = graph.getNode(id);
      const neighbors = graph.getNeighbors(id).map((edge) => ({
        name: graph.getNode(edge.to)?.name ?? edge.to,
        distance: edge.weight,
        isAccessible: edge.isAccessible,
      }));
      return {
        nodeName: node?.name ?? id,
        neighbors,
      };
    });

  if (!result.found) {
    let accessibleFallbackAvailable = false;
    if (accessibleOnly) {
      const standardGraph = new CampusGraph(locations, paths, false);
      const standardResult = runDijkstra(standardGraph, startId, endId);
      accessibleFallbackAvailable = standardResult.found;
    }

    return {
      reachable: false,
      accessibleFallbackAvailable,
      startLocation,
      endLocation,
      message: accessibleOnly && accessibleFallbackAvailable
        ? `No continuous step-free accessible route exists between ${startLocation.name} and ${endLocation.name}. Disable "Accessible Route Only" to view standard stair routes.`
        : `No valid connected pathway exists between ${startLocation.name} and ${endLocation.name}.`,
      totalDistance: 0,
      estimatedTimeMinutes: 0,
      accessibleOnly,
      isFullyAccessible: false,
      pathNodes: [],
      polyline: [],
      instructions: [],
      nearbyFacilities: findNearbyLocations(endLocation.coordinates, locations, endLocation.id, 300),
      graphTrace: {
        totalNodes: graph.getNodeCount(),
        totalEdges: graph.getEdgeCount(),
        visitedNodesCount: result.visitedOrder.length,
        visitedOrder: result.visitedOrder,
        adjacencySummary: buildAdjacencySummary([startId]),
      },
    };
  }

  const pathNodes = result.nodeIds
    .map((id) => graph.getNode(id))
    .filter((n): n is LocationDTO => Boolean(n));

  const walkingMetersPerMinute = accessibleOnly ? 65 : 80;
  const estimatedTimeMinutes = Math.max(
    1,
    Math.round((result.totalDistance / walkingMetersPerMinute) * 10) / 10,
  );

  let cumulativeDistance = 0;
  const instructions: RouteStepInstruction[] = result.edgesUsed.map((edge, idx) => {
    const fromLoc = pathNodes[idx];
    const toLoc = pathNodes[idx + 1];
    cumulativeDistance += edge.weight;
    const direction = calculateCompassDirection(fromLoc.coordinates, toLoc.coordinates);
    const pathwayText = formatPathwayLabel(edge.pathwayType);
    const estimatedSeconds = Math.max(10, Math.round((edge.weight / walkingMetersPerMinute) * 60));

    const noteSuffix = edge.surfaceNote ? ` (${edge.surfaceNote})` : '';
    const instruction =
      idx === 0
        ? `Start at ${fromLoc.name} and head ${direction} along the ${pathwayText} for ${edge.weight}m toward ${toLoc.name}${noteSuffix}.`
        : idx === result.edgesUsed.length - 1
          ? `Continue ${direction} on the ${pathwayText} for ${edge.weight}m to arrive at ${toLoc.name}${noteSuffix}.`
          : `From ${fromLoc.name}, proceed ${direction} via the ${pathwayText} for ${edge.weight}m to ${toLoc.name}${noteSuffix}.`;

    return {
      stepNumber: idx + 1,
      fromId: fromLoc.id,
      fromName: fromLoc.name,
      toId: toLoc.id,
      toName: toLoc.name,
      distance: edge.weight,
      cumulativeDistance,
      estimatedSeconds,
      direction,
      pathwayType: edge.pathwayType,
      isAccessible: edge.isAccessible,
      instruction,
    };
  });

  const isFullyAccessible =
    result.edgesUsed.every((e) => e.isAccessible) &&
    pathNodes.every((n) => n.isAccessible);

  return {
    reachable: true,
    startLocation,
    endLocation,
    totalDistance: result.totalDistance,
    estimatedTimeMinutes,
    accessibleOnly,
    isFullyAccessible,
    pathNodes,
    polyline: pathNodes.map((n) => [n.coordinates.lat, n.coordinates.lng]),
    instructions,
    nearbyFacilities: findNearbyLocations(endLocation.coordinates, locations, endLocation.id, 300),
    graphTrace: {
      totalNodes: graph.getNodeCount(),
      totalEdges: graph.getEdgeCount(),
      visitedNodesCount: result.visitedOrder.length,
      visitedOrder: result.visitedOrder,
      adjacencySummary: buildAdjacencySummary(result.nodeIds),
    },
  };
}
