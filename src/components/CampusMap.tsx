import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import type { LocationDTO, PathDTO, ShortestRouteResponse } from '../types/campus.ts';

interface CampusMapProps {
  locations: LocationDTO[];
  paths: PathDTO[];
  route: ShortestRouteResponse | null;
  startId: string;
  endId: string;
  highlightedLocationId?: string | null;
  onSelectStart?: (id: string) => void;
  onSelectDestination?: (id: string) => void;
  onSelectNearbyCenter?: (loc: LocationDTO) => void;
  onPickCoordinate?: (lat: number, lng: number) => void;
  heightClass?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function CampusMap({
  locations,
  paths,
  route,
  startId,
  endId,
  highlightedLocationId,
  onSelectStart,
  onSelectDestination,
  onSelectNearbyCenter,
  onPickCoordinate,
  heightClass = 'h-[480px] lg:h-[620px]',
}: CampusMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayersRef = useRef<L.LayerGroup | null>(null);
  const baseLayersRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [mapMode, setMapMode] = useState<'satellite' | 'street'>('satellite');

  const callbacksRef = useRef({
    onSelectStart,
    onSelectDestination,
    onSelectNearbyCenter,
    onPickCoordinate,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSelectStart,
      onSelectDestination,
      onSelectNearbyCenter,
      onPickCoordinate,
    };
  }, [onSelectStart, onSelectDestination, onSelectNearbyCenter, onPickCoordinate]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [13.9612, 75.5092],
      zoom: 17,
      minZoom: 15,
      maxZoom: 19,
      zoomControl: true,
    });

    tileLayersRef.current = L.layerGroup().addTo(map);
    baseLayersRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      callbacksRef.current.onPickCoordinate?.(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6)),
      );
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch between Satellite (default) and Street tile layers
  useEffect(() => {
    const tileGroup = tileLayersRef.current;
    if (!tileGroup) return;

    tileGroup.clearLayers();

    if (mapMode === 'satellite') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
          maxZoom: 19,
        },
      ).addTo(tileGroup);

      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          opacity: 0.85,
        },
      ).addTo(tileGroup);
    } else {
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(tileGroup);
    }
  }, [mapMode]);

  // Draw campus graph edges, highlighted shortest route, and building markers
  useEffect(() => {
    const map = mapRef.current;
    const baseGroup = baseLayersRef.current;
    const routeGroup = routeLayerRef.current;
    const markerGroup = markersLayerRef.current;

    if (!map || !baseGroup || !routeGroup || !markerGroup) return;

    baseGroup.clearLayers();
    routeGroup.clearLayers();
    markerGroup.clearLayers();

    const locById = new Map(locations.map((l) => [l.id, l]));

    // 1. Draw subtle campus walkway graph edges
    for (const edge of paths) {
      const from = locById.get(edge.fromLocation);
      const to = locById.get(edge.toLocation);
      if (!from || !to) continue;

      L.polyline(
        [
          [from.coordinates.lat, from.coordinates.lng],
          [to.coordinates.lat, to.coordinates.lng],
        ],
        {
          color:
            mapMode === 'satellite'
              ? edge.isAccessible
                ? '#f8fafc'
                : '#fde68a'
              : edge.isAccessible
                ? '#64748b'
                : '#94a3b8',
          weight: mapMode === 'satellite' ? 2.5 : 2,
          opacity: mapMode === 'satellite' ? 0.65 : 0.45,
          dashArray: edge.isAccessible ? undefined : '5, 5',
        },
      ).addTo(baseGroup);
    }

    // 2. Draw highlighted shortest route if available
    const routeNodeIds = new Set<string>();
    const routeOrderMap = new Map<string, number>();

    if (route && route.reachable && route.polyline.length >= 2) {
      const routeColor = route.accessibleOnly ? '#14b8a6' : '#3b82f6';
      const glowColor = mapMode === 'satellite' ? '#ffffff' : route.accessibleOnly ? '#99f6e4' : '#93c5fd';

      // Outer halo for clear contrast against satellite and map tiles
      L.polyline(route.polyline, {
        color: glowColor,
        weight: 11,
        opacity: mapMode === 'satellite' ? 0.85 : 0.65,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(routeGroup);

      // Primary route line
      const activeLine = L.polyline(route.polyline, {
        color: routeColor,
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(routeGroup);

      route.pathNodes.forEach((node, idx) => {
        routeNodeIds.add(node.id);
        routeOrderMap.set(node.id, idx + 1);
      });

      map.fitBounds(activeLine.getBounds(), { padding: [56, 56], maxZoom: 18 });
    } else if (locations.length > 0 && !highlightedLocationId) {
      const bounds = L.latLngBounds(
        locations.map((l) => [l.coordinates.lat, l.coordinates.lng] as [number, number]),
      );
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [44, 44], maxZoom: 17 });
      }
    }

    // 3. Draw custom interactive markers for every campus location
    for (const loc of locations) {
      const isStart = loc.id === startId;
      const isEnd = loc.id === endId;
      const isWaypoint = routeNodeIds.has(loc.id) && !isStart && !isEnd;
      const isFocused = loc.id === highlightedLocationId;
      const stepNumber = routeOrderMap.get(loc.id);

      let bgColor = '#1e3a8a';
      let ringColor = '#ffffff';
      let markerLabel = loc.code.split('-')[0];

      if (isStart) {
        bgColor = '#15803d';
        ringColor = '#dcfce7';
        markerLabel = 'START';
      } else if (isEnd) {
        bgColor = '#dc2626';
        ringColor = '#fee2e2';
        markerLabel = 'DEST';
      } else if (isWaypoint && stepNumber) {
        bgColor = route?.accessibleOnly ? '#0d9488' : '#2563eb';
        ringColor = '#dbeafe';
        markerLabel = String(stepNumber);
      } else if (isFocused) {
        bgColor = '#0284c7';
        ringColor = '#e0f2fe';
      }

      const iconHtml = `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="
            background:${bgColor};
            color:#ffffff;
            border:2.5px solid ${ringColor};
            border-radius:9999px;
            padding:3px 9px;
            font-size:11px;
            font-weight:700;
            letter-spacing:0.02em;
            box-shadow:0 4px 10px rgba(15,23,42,0.22);
            white-space:nowrap;
            font-family:'Plus Jakarta Sans',sans-serif;
          ">${escapeHtml(markerLabel)}</div>
          <div style="
            margin-top:2px;
            background:rgba(255,255,255,0.94);
            color:#0f172a;
            border:1px solid #cbd5e1;
            border-radius:6px;
            padding:1px 6px;
            font-size:11px;
            font-weight:600;
            box-shadow:0 2px 5px rgba(15,23,42,0.08);
            white-space:nowrap;
          ">${escapeHtml(loc.name)}</div>
        </div>
      `;

      const icon = L.divIcon({
        html: iconHtml,
        className: 'campus-marker-label',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([loc.coordinates.lat, loc.coordinates.lng], { icon }).addTo(
        markerGroup,
      );

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '210px';
      popupEl.innerHTML = `
        <div style="font-family:'DM Sans',sans-serif;color:#0f172a;">
          <div style="font-size:11px;color:#475569;font-weight:600;">${escapeHtml(loc.category)} · ${escapeHtml(loc.code)}</div>
          <div style="font-size:14px;font-weight:700;margin-top:2px;">${escapeHtml(loc.name)}</div>
          <p style="font-size:12px;color:#475569;margin:6px 0 8px;line-height:1.4;">${escapeHtml(loc.description)}</p>
          <div style="font-size:11px;color:#334155;margin-bottom:10px;">
            ${loc.isAccessible ? 'Step-free access' : 'Stairs required'} · ${escapeHtml(loc.openHours)}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button data-action="start" style="flex:1;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:6px;padding:5px 8px;font-size:11px;font-weight:600;cursor:pointer;">Set Start</button>
            <button data-action="dest" style="flex:1;background:#1d4ed8;color:#ffffff;border:none;border-radius:6px;padding:5px 8px;font-size:11px;font-weight:600;cursor:pointer;">Set Dest</button>
          </div>
          <button data-action="nearby" style="width:100%;margin-top:6px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:500;cursor:pointer;">Show Nearby Facilities</button>
        </div>
      `;

      popupEl.querySelector('[data-action="start"]')?.addEventListener('click', () => {
        callbacksRef.current.onSelectStart?.(loc.id);
        marker.closePopup();
      });
      popupEl.querySelector('[data-action="dest"]')?.addEventListener('click', () => {
        callbacksRef.current.onSelectDestination?.(loc.id);
        marker.closePopup();
      });
      popupEl.querySelector('[data-action="nearby"]')?.addEventListener('click', () => {
        callbacksRef.current.onSelectNearbyCenter?.(loc);
        marker.closePopup();
      });

      marker.bindPopup(popupEl);

      if (isFocused) {
        map.setView([loc.coordinates.lat, loc.coordinates.lng], 18, { animate: true });
      }
    }
  }, [locations, paths, route, startId, endId, highlightedLocationId, mapMode]);

  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
      <div ref={containerRef} className={`w-full ${heightClass}`} />

      {/* Satellite / Street Map View Switcher */}
      <div className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1 p-1 rounded-lg bg-white/95 backdrop-blur-sm border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setMapMode('satellite')}
          className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            mapMode === 'satellite'
              ? 'bg-blue-700 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          Satellite
        </button>
        <button
          type="button"
          onClick={() => setMapMode('street')}
          className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            mapMode === 'street'
              ? 'bg-blue-700 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          Street
        </button>
      </div>

      {/* Clean Map Legend Overlay */}
      <div className="bg-white/95 backdrop-blur-sm border-t border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-700 inline-block" />
            <span>Start Point</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
            <span>Destination</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-1 bg-blue-600 inline-block rounded" />
            <span>Shortest Route</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-1 bg-teal-600 inline-block rounded" />
            <span>Step-Free Route</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-slate-400 inline-block" />
            <span>Stair Pathway</span>
          </span>
        </div>
        <span className="text-slate-500">Click any marker on the map to set Start or Destination</span>
      </div>
    </div>
  );
}
