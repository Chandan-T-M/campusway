import {
  Accessibility,
  AlertCircle,
  ArrowUpDown,
  Clock,
  Code2,
  Compass,
  MapPin,
  Navigation,
  Route,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CampusMap } from '../components/CampusMap.tsx';
import { ApiClient } from '../services/api.ts';
import type {
  LocationCategory,
  LocationDTO,
  NearbyFacility,
  PathDTO,
  ShortestRouteResponse,
} from '../types/campus.ts';

interface NavigatorViewProps {
  locations: LocationDTO[];
  paths: PathDTO[];
  initialStartId?: string;
  initialEndId?: string;
  initialAccessibleOnly?: boolean;
  autoCalculateTrigger?: number;
}

const CATEGORIES: Array<'All' | LocationCategory> = [
  'All',
  'Gate',
  'Administration',
  'Academic',
  'Facility',
  'Recreation',
  'Parking',
];

export function NavigatorView({
  locations,
  paths,
  initialStartId,
  initialEndId,
  initialAccessibleOnly = false,
  autoCalculateTrigger = 0,
}: NavigatorViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | LocationCategory>('All');
  const [startId, setStartId] = useState<string>(initialStartId || '');
  const [endId, setEndId] = useState<string>(initialEndId || '');
  const [accessibleOnly, setAccessibleOnly] = useState<boolean>(initialAccessibleOnly);

  const [routeResult, setRouteResult] = useState<ShortestRouteResponse | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showGraphTrace, setShowGraphTrace] = useState(false);

  const [nearbyTarget, setNearbyTarget] = useState<LocationDTO | null>(null);
  const [nearbyList, setNearbyList] = useState<NearbyFacility[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);

  // Sync defaults once locations arrive
  useEffect(() => {
    if (locations.length === 0) return;

    if (initialStartId && locations.some((l) => l.id === initialStartId)) {
      setStartId(initialStartId);
    } else if (!startId || !locations.some((l) => l.id === startId)) {
      const gate = locations.find((l) => l.name.toLowerCase().includes('main gate'));
      setStartId(gate?.id ?? locations[0].id);
    }

    if (initialEndId && locations.some((l) => l.id === initialEndId)) {
      setEndId(initialEndId);
    } else if (!endId || !locations.some((l) => l.id === endId)) {
      const cs = locations.find((l) => l.name.toLowerCase().includes('computer science'));
      setEndId(cs?.id ?? locations[Math.min(1, locations.length - 1)].id);
    }
  }, [locations, initialStartId, initialEndId]);

  useEffect(() => {
    if (initialStartId) setStartId(initialStartId);
    if (initialEndId) setEndId(initialEndId);
    setAccessibleOnly(initialAccessibleOnly);
  }, [initialStartId, initialEndId, initialAccessibleOnly, autoCalculateTrigger]);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locations.filter((loc) => {
      const matchesCategory = selectedCategory === 'All' || loc.category === selectedCategory;
      const matchesSearch =
        !q ||
        loc.name.toLowerCase().includes(q) ||
        loc.code.toLowerCase().includes(q) ||
        loc.facilities.some((f) => f.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [locations, searchQuery, selectedCategory]);

  const handleFindRoute = async (
    overrideStart?: string,
    overrideEnd?: string,
    overrideAccessible?: boolean,
  ) => {
    const sId = overrideStart ?? startId;
    const eId = overrideEnd ?? endId;
    const acc = overrideAccessible ?? accessibleOnly;

    if (!sId || !eId) {
      setErrorMsg('Please select both a starting location and a destination.');
      return;
    }

    setLoadingRoute(true);
    setErrorMsg(null);
    try {
      const res = await ApiClient.findShortestRoute({
        startId: sId,
        endId: eId,
        accessibleOnly: acc,
      });
      setRouteResult(res);
      if (res.endLocation) {
        setNearbyTarget(res.endLocation);
        setNearbyList(res.nearbyFacilities);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to calculate route.');
      setRouteResult(null);
    } finally {
      setLoadingRoute(false);
    }
  };

  // Auto-calculate when launched via quick route or history replay
  useEffect(() => {
    if (autoCalculateTrigger > 0 && initialStartId && initialEndId) {
      handleFindRoute(initialStartId, initialEndId, initialAccessibleOnly);
    }
  }, [autoCalculateTrigger]);

  const handleSwapLocations = () => {
    setStartId(endId);
    setEndId(startId);
  };

  const handleInspectNearby = async (loc: LocationDTO) => {
    setNearbyTarget(loc);
    setLoadingNearby(true);
    try {
      const res = await ApiClient.getNearbyLocations({
        lat: loc.coordinates.lat,
        lng: loc.coordinates.lng,
        radius: 300,
        excludeId: loc.id,
      });
      setNearbyList(res.nearby);
    } catch {
      setNearbyList([]);
    } finally {
      setLoadingNearby(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          PESITM Campus Navigator
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600">
          NH 206 Sagar Road, Shivamogga · Select a starting building and destination or click any map
          marker to compute the shortest route.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control & Route Details Panel */}
        <div className="lg:col-span-5 space-y-5">
          {/* Route Planner Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            {/* Search Bar */}
            <div>
              <label
                htmlFor="campus-search"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Search Building or Facility
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="campus-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g., Library, Computer Science, Canteen..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 bg-white text-slate-900"
                />
              </div>
            </div>

            {/* Category Filter Controls */}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter locations by category">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Quick Filtered Suggestions when searching */}
            {(searchQuery.trim() || selectedCategory !== 'All') && (
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-40 overflow-y-auto bg-slate-50">
                {filteredLocations.length === 0 ? (
                  <p className="px-3 py-2.5 text-xs text-slate-500">
                    No matching campus locations found.
                  </p>
                ) : (
                  filteredLocations.map((loc) => (
                    <div
                      key={loc.id}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs hover:bg-white"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{loc.name}</p>
                        <p className="text-slate-500">
                          {loc.category} · {loc.code}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setStartId(loc.id)}
                          className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 hover:border-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                        >
                          Start
                        </button>
                        <button
                          type="button"
                          onClick={() => setEndId(loc.id)}
                          className="px-2 py-1 rounded bg-blue-700 text-white hover:bg-blue-800 font-medium cursor-pointer"
                        >
                          Dest
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Start & Destination Selectors */}
            <div className="space-y-3 pt-1">
              <div>
                <label
                  htmlFor="start-select"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Starting Location
                </label>
                <select
                  id="start-select"
                  value={startId}
                  onChange={(e) => setStartId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Select starting building...</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSwapLocations}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>Swap Start &amp; Destination</span>
                </button>
              </div>

              <div>
                <label
                  htmlFor="end-select"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Destination Location
                </label>
                <select
                  id="end-select"
                  value={endId}
                  onChange={(e) => setEndId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Select destination building...</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Accessible Toggle */}
            <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={accessibleOnly}
                onChange={(e) => setAccessibleOnly(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span className="text-sm text-slate-700 leading-snug">
                <span className="font-medium text-slate-900">Step-free accessible route only</span>
                <span className="block text-xs text-slate-500">
                  Avoids stair shortcuts and prioritizes paved ramps and covered corridors.
                </span>
              </span>
            </label>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleFindRoute()}
              disabled={loadingRoute || locations.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              <span>{loadingRoute ? 'Calculating Shortest Path...' : 'Find Shortest Route'}</span>
            </button>
          </div>

          {/* Route Output Details */}
          {routeResult && !routeResult.reachable && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-amber-950">No Valid Route Found</h2>
                  <p className="mt-1 text-sm text-amber-900 leading-relaxed">
                    {routeResult.message}
                  </p>
                  {routeResult.accessibleFallbackAvailable && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccessibleOnly(false);
                        handleFindRoute(startId, endId, false);
                      }}
                      className="mt-3 inline-flex items-center px-3.5 py-1.5 text-xs font-semibold text-amber-950 bg-white border border-amber-300 rounded-lg hover:bg-amber-100 cursor-pointer"
                    >
                      Calculate Standard Route Instead
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {routeResult && routeResult.reachable && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Dijkstra Shortest Path · {routeResult.pathNodes.length} Waypoints
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                    {routeResult.startLocation?.name} to {routeResult.endLocation?.name}
                  </h2>
                </div>
                {routeResult.isFullyAccessible && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 shrink-0">
                    <Accessibility className="w-4 h-4" />
                    <span>Step-Free</span>
                  </span>
                )}
              </div>

              {/* Distance & Walking Time Metrics */}
              <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Total Distance</p>
                  <p className="mt-0.5 text-lg font-bold font-mono-tabular text-blue-700">
                    {routeResult.totalDistance} m
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Walking Time</p>
                  <p className="mt-0.5 text-lg font-bold font-mono-tabular text-slate-900 inline-flex items-center gap-1">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>{routeResult.estimatedTimeMinutes} min</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Segments</p>
                  <p className="mt-0.5 text-lg font-bold font-mono-tabular text-slate-900">
                    {routeResult.instructions.length}
                  </p>
                </div>
              </div>

              {/* Path Sequence Summary */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Shortest Route Path</p>
                <p className="text-sm text-slate-800 leading-relaxed font-medium">
                  {routeResult.pathNodes.map((node) => node.name).join(' → ')}
                </p>
              </div>

              {/* Turn-by-turn Instructions */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-3">
                  Step-by-Step Navigation Instructions
                </p>
                <ol className="space-y-3">
                  {routeResult.instructions.map((step) => (
                    <li
                      key={`${step.stepNumber}-${step.toId}`}
                      className="flex items-start gap-3 text-sm"
                    >
                      <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {step.stepNumber}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-slate-800 leading-relaxed">{step.instruction}</p>
                        <p className="mt-1 text-xs text-slate-500 font-mono-tabular">
                          <Compass className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-slate-400" />
                          {step.direction} · {step.distance} m · Cumulative {step.cumulativeDistance} m
                          {!step.isAccessible && ' · Includes stairs'}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* DSA Graph Trace Toggle */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowGraphTrace((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  <Code2 className="w-4 h-4" />
                  <span>
                    {showGraphTrace
                      ? 'Hide Dijkstra & Adjacency List Trace'
                      : 'Inspect Dijkstra & Adjacency List Trace'}
                  </span>
                </button>

                {showGraphTrace && (
                  <div className="mt-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-2.5">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-700 font-mono-tabular">
                      <span>Graph Nodes (V): {routeResult.graphTrace.totalNodes}</span>
                      <span>Directed Edges (E): {routeResult.graphTrace.totalEdges}</span>
                      <span>PQ Extractions: {routeResult.graphTrace.visitedNodesCount}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-700">Priority Queue Visit Order:</p>
                      <p className="mt-0.5 text-slate-600 font-mono-tabular">
                        {routeResult.graphTrace.visitedOrder.join(' → ')}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-700 mb-1">
                        Adjacency List Along Optimal Path:
                      </p>
                      <div className="space-y-1">
                        {routeResult.graphTrace.adjacencySummary.map((entry) => (
                          <div key={entry.nodeName} className="text-slate-600 font-mono-tabular">
                            <span className="font-semibold text-slate-800">{entry.nodeName}:</span>{' '}
                            {entry.neighbors
                              .map((n) => `${n.name} (${n.distance}m)`)
                              .join(', ')}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Nearby Facilities Panel */}
          {nearbyTarget && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Nearby Facilities near {nearbyTarget.name}
                </h3>
                <span className="text-xs text-slate-500 font-mono-tabular">Within 300 m</span>
              </div>

              {loadingNearby ? (
                <p className="mt-3 text-xs text-slate-500">Scanning campus coordinates...</p>
              ) : nearbyList.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No other mapped facilities within 300 meters.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {nearbyList.slice(0, 4).map((item) => (
                    <li
                      key={item.location.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">{item.location.name}</p>
                        <p className="text-xs text-slate-500">
                          {item.location.category} ·{' '}
                          <span className="font-mono-tabular">{item.straightLineDistance} m</span>{' '}
                          away
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEndId(item.location.id);
                          handleFindRoute(startId, item.location.id, accessibleOnly);
                        }}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                      >
                        Route Here
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right Interactive OpenStreetMap Canvas */}
        <div className="lg:col-span-7 space-y-3">
          <CampusMap
            locations={locations}
            paths={paths}
            route={routeResult}
            startId={startId}
            endId={endId}
            onSelectStart={(id) => {
              setStartId(id);
              setErrorMsg(null);
            }}
            onSelectDestination={(id) => {
              setEndId(id);
              setErrorMsg(null);
            }}
            onSelectNearbyCenter={handleInspectNearby}
          />

          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Route className="w-4 h-4 text-blue-700" />
              <span>
                Graph Topology: <strong className="text-slate-900">{locations.length}</strong>{' '}
                vertices, <strong className="text-slate-900">{paths.length}</strong> weighted
                edges
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-700" />
              <span>OpenStreetMap live vector &amp; campus coordinate projection</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
