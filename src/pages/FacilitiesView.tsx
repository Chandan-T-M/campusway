import { Accessibility, Clock, Compass, MapPin, Navigation, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SafeImage } from '../components/SafeImage.tsx';
import { ApiClient } from '../services/api.ts';
import type { LocationCategory, LocationDTO, NearbyFacility } from '../types/campus.ts';

const BUILDING_PHOTOS: Record<string, string> = {
  'GATE-01': '/src/assets/images/pesitm_main_gate.png',
  'ADM-01': '/src/assets/images/pesitm_campus_front.jpg',
  'LIB-01': '/src/assets/images/pesitm_library.jpg',
  'CSE-01': '/src/assets/images/pesitm_cse_dept.jpg',
  'CLAB-01': '/src/assets/images/pesitm_computer_lab.jpg',
  'CAFE-01': '/src/assets/images/pesitm_canteen.jpg',
  'AUD-01': '/src/assets/images/pesitm_auditorium.jpg',
  'HSTL-01': '/src/assets/images/pesitm_hostel.jpg',
  'SPRT-01': '/src/assets/images/pesitm_campus_aerial_view.png',
  'PARK-01': '/src/assets/images/pesitm_entrance_library.png',
};

interface FacilitiesViewProps {
  locations: LocationDTO[];
  onNavigateToBuilding: (destinationId: string) => void;
}

const CATEGORIES: Array<'All' | LocationCategory> = [
  'All',
  'Academic',
  'Facility',
  'Administration',
  'Gate',
  'Recreation',
  'Parking',
];

export function FacilitiesView({ locations, onNavigateToBuilding }: FacilitiesViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | LocationCategory>('All');
  const [accessibleOnly, setAccessibleOnly] = useState(false);

  const [referenceId, setReferenceId] = useState<string>('');
  const [radiusMeters, setRadiusMeters] = useState<number>(250);
  const [nearbyFacilities, setNearbyFacilities] = useState<NearbyFacility[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);

  useEffect(() => {
    if (locations.length > 0 && !referenceId) {
      setReferenceId(locations[0].id);
    }
  }, [locations, referenceId]);

  useEffect(() => {
    const refLoc = locations.find((l) => l.id === referenceId);
    if (!refLoc) return;

    setLoadingNearby(true);
    ApiClient.getNearbyLocations({
      lat: refLoc.coordinates.lat,
      lng: refLoc.coordinates.lng,
      radius: radiusMeters,
      excludeId: refLoc.id,
    })
      .then((res) => setNearbyFacilities(res.nearby))
      .catch(() => setNearbyFacilities([]))
      .finally(() => setLoadingNearby(false));
  }, [referenceId, radiusMeters, locations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return locations.filter((loc) => {
      const catOk = category === 'All' || loc.category === category;
      const accOk = !accessibleOnly || loc.isAccessible;
      const searchOk =
        !q ||
        loc.name.toLowerCase().includes(q) ||
        loc.code.toLowerCase().includes(q) ||
        loc.description.toLowerCase().includes(q) ||
        loc.facilities.some((f) => f.toLowerCase().includes(q));
      return catOk && accOk && searchOk;
    });
  }, [locations, search, category, accessibleOnly]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Campus Facilities Directory
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600 max-w-2xl">
          Search academic departments, laboratories, libraries, and campus amenities by name,
          category, accessibility, or proximity to a reference coordinate.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search buildings, codes, or amenities (e.g. Wi-Fi, Robotics, EV)..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white text-slate-900"
            />
          </div>

          <div className="md:col-span-6 flex items-center justify-between md:justify-end gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={accessibleOnly}
                onChange={(e) => setAccessibleOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Step-free buildings only</span>
            </label>
            <span className="text-xs font-medium text-slate-500 font-mono-tabular">
              {filtered.length} of {locations.length} shown
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Facility categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-slate-900">No matching facilities found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search term or switching back to &ldquo;All&rdquo; categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setAccessibleOnly(false);
            }}
            className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((loc) => {
            const photoUrl = BUILDING_PHOTOS[loc.code];
            return (
              <article
                key={loc.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {photoUrl && (
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-200">
                      <SafeImage
                        src={photoUrl}
                        alt={`${loc.name} at PESITM Shivamogga`}
                        fallbackTitle={loc.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">
                      {loc.category} · <span className="font-mono-tabular">{loc.code}</span> ·{' '}
                      {loc.floorCount} {loc.floorCount === 1 ? 'Floor' : 'Floors'}
                    </p>
                    <h2 className="mt-1.5 text-lg font-bold text-slate-900">{loc.name}</h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{loc.description}</p>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{loc.openHours}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Accessibility className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {loc.isAccessible ? 'Step-free entrance & ramps' : 'Stair access only'}
                        </span>
                      </p>
                      <p className="flex items-center gap-2 font-mono-tabular">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {loc.coordinates.lat.toFixed(4)}, {loc.coordinates.lng.toFixed(4)}
                        </span>
                      </p>
                    </div>

                    {loc.facilities.length > 0 && (
                      <p className="mt-3 text-xs text-slate-500 leading-relaxed">
                        <strong className="text-slate-700 font-medium">Amenities:</strong>{' '}
                        {loc.facilities.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onNavigateToBuilding(loc.id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Calculate Shortest Route Here</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Coordinate Proximity Finder */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Nearby Facilities by Map Coordinates
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select a reference building to calculate straight-line Haversine distances to nearby
              campus amenities.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Reference building"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  Near {loc.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Search radius"
              value={radiusMeters}
              onChange={(e) => setRadiusMeters(Number(e.target.value))}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 font-mono-tabular"
            >
              <option value={150}>Within 150 m</option>
              <option value={250}>Within 250 m</option>
              <option value={400}>Within 400 m</option>
            </select>
          </div>
        </div>

        {loadingNearby ? (
          <p className="pt-4 text-sm text-slate-500">Computing coordinate distances...</p>
        ) : nearbyFacilities.length === 0 ? (
          <p className="pt-4 text-sm text-slate-500">
            No other facilities found within {radiusMeters} meters of the selected location.
          </p>
        ) : (
          <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {nearbyFacilities.map((item) => (
              <div
                key={item.location.id}
                className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {item.location.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <Compass className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-slate-400" />
                    <span className="font-mono-tabular font-semibold text-blue-700">
                      {item.straightLineDistance} m
                    </span>{' '}
                    · {item.location.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateToBuilding(item.location.id)}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                >
                  Route
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
