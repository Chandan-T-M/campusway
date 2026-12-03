import { AlertCircle, CheckCircle2, Edit3, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppPage } from '../components/Navbar.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiClient } from '../services/api.ts';
import type {
  AdminStatsDTO,
  LocationCategory,
  LocationDTO,
  NavigationHistoryDTO,
  PathDTO,
  PathwayType,
} from '../types/campus.ts';

interface AdminViewProps {
  locations: LocationDTO[];
  paths: PathDTO[];
  onDataChanged: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

const LOCATION_CATEGORIES: LocationCategory[] = [
  'Gate',
  'Administration',
  'Academic',
  'Facility',
  'Recreation',
  'Parking',
];

const PATHWAY_TYPES: Array<{ value: PathwayType; label: string }> = [
  { value: 'paved_walkway', label: 'Paved Walkway' },
  { value: 'covered_corridor', label: 'Covered Corridor' },
  { value: 'ramp_route', label: 'Accessible Ramp' },
  { value: 'stair_access', label: 'Staircase Shortcut' },
];

export function AdminView({
  locations,
  paths,
  onDataChanged,
  onNavigate,
}: AdminViewProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'locations' | 'paths' | 'history'>('locations');
  const [stats, setStats] = useState<AdminStatsDTO | null>(null);
  const [adminHistory, setAdminHistory] = useState<NavigationHistoryDTO[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Location Form State
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [locName, setLocName] = useState('');
  const [locCode, setLocCode] = useState('');
  const [locCategory, setLocCategory] = useState<LocationCategory>('Academic');
  const [locDesc, setLocDesc] = useState('');
  const [locLat, setLocLat] = useState('13.9615');
  const [locLng, setLocLng] = useState('75.5095');
  const [locFacilities, setLocFacilities] = useState('');
  const [locHours, setLocHours] = useState('08:00 AM - 07:00 PM');
  const [locFloors, setLocFloors] = useState('2');
  const [locAccessible, setLocAccessible] = useState(true);
  const [savingLoc, setSavingLoc] = useState(false);

  // Path Form State
  const [pathFrom, setPathFrom] = useState('');
  const [pathTo, setPathTo] = useState('');
  const [pathDistance, setPathDistance] = useState('120');
  const [pathType, setPathType] = useState<PathwayType>('paved_walkway');
  const [pathBidirectional, setPathBidirectional] = useState(true);
  const [pathAccessible, setPathAccessible] = useState(true);
  const [pathNote, setPathNote] = useState('Paved campus footpath');
  const [savingPath, setSavingPath] = useState(false);

  const loadAdminData = async () => {
    if (!user || user.role !== 'admin') return;
    try {
      const [statsRes, historyRes] = await Promise.all([
        ApiClient.getAdminStats(),
        ApiClient.getAdminHistory(),
      ]);
      setStats(statsRes.stats);
      setAdminHistory(historyRes.history);
    } catch {
      // Errors handled on actions
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [user, locations.length, paths.length]);

  useEffect(() => {
    if (locations.length >= 2 && !pathFrom && !pathTo) {
      setPathFrom(locations[0].id);
      setPathTo(locations[1].id);
    }
  }, [locations, pathFrom, pathTo]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Admin Authorization Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Only authenticated campus administrators can add buildings, modify graph pathways, or
            audit campus navigation logs.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            Sign In as Administrator
          </button>
        </div>
      </div>
    );
  }

  const resetLocationForm = () => {
    setEditingLocId(null);
    setLocName('');
    setLocCode('');
    setLocCategory('Academic');
    setLocDesc('');
    setLocLat('13.9615');
    setLocLng('75.5095');
    setLocFacilities('');
    setLocHours('08:00 AM - 07:00 PM');
    setLocFloors('2');
    setLocAccessible(true);
  };

  const handleEditLocation = (loc: LocationDTO) => {
    setEditingLocId(loc.id);
    setLocName(loc.name);
    setLocCode(loc.code);
    setLocCategory(loc.category);
    setLocDesc(loc.description);
    setLocLat(String(loc.coordinates.lat));
    setLocLng(String(loc.coordinates.lng));
    setLocFacilities(loc.facilities.join(', '));
    setLocHours(loc.openHours);
    setLocFloors(String(loc.floorCount));
    setLocAccessible(loc.isAccessible);
    setActiveTab('locations');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingLoc(true);

    try {
      const payload = {
        name: locName,
        code: locCode,
        category: locCategory,
        description: locDesc,
        coordinates: {
          lat: Number(locLat),
          lng: Number(locLng),
        },
        facilities: locFacilities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isAccessible: locAccessible,
        openHours: locHours,
        floorCount: Number(locFloors) || 1,
      };

      if (editingLocId) {
        await ApiClient.updateLocation(editingLocId, payload);
        setFeedback({ type: 'success', text: `Updated campus location "${locName}".` });
      } else {
        await ApiClient.createLocation(payload);
        setFeedback({ type: 'success', text: `Added new campus location "${locName}".` });
      }

      resetLocationForm();
      await onDataChanged();
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save campus location.',
      });
    } finally {
      setSavingLoc(false);
    }
  };

  const handleDeleteLocation = async (loc: LocationDTO) => {
    setFeedback(null);
    try {
      await ApiClient.deleteLocation(loc.id);
      if (editingLocId === loc.id) resetLocationForm();
      setFeedback({
        type: 'success',
        text: `Removed "${loc.name}" and its connected pathways.`,
      });
      await onDataChanged();
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete location.',
      });
    }
  };

  const handleCreatePath = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingPath(true);

    try {
      await ApiClient.createPath({
        fromLocation: pathFrom,
        toLocation: pathTo,
        distance: Number(pathDistance),
        isBidirectional: pathBidirectional,
        isAccessible: pathAccessible,
        pathwayType: pathType,
        surfaceNote: pathNote,
      });
      setFeedback({ type: 'success', text: 'New weighted pathway edge added to campus graph.' });
      await onDataChanged();
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to create pathway.',
      });
    } finally {
      setSavingPath(false);
    }
  };

  const handleTogglePathAccessibility = async (edge: PathDTO) => {
    setFeedback(null);
    try {
      await ApiClient.updatePath(edge.id, { isAccessible: !edge.isAccessible });
      await onDataChanged();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update pathway.',
      });
    }
  };

  const handleDeletePath = async (id: string) => {
    setFeedback(null);
    try {
      await ApiClient.deletePath(id);
      setFeedback({ type: 'success', text: 'Pathway edge removed from campus graph.' });
      await onDataChanged();
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete pathway.',
      });
    }
  };

  const locNameMap = new Map(locations.map((l) => [l.id, l.name]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Campus Administration Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage campus buildings, weighted graph pathways, and inspect navigation records.
          </p>
        </div>
        {stats && (
          <span className="text-xs font-medium text-slate-500 font-mono-tabular">
            Persistence: {stats.storageMode === 'mongodb' ? 'MongoDB Connected' : 'Local Datastore'}
          </span>
        )}
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Locations</p>
          <p className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
            {stats?.totalLocations ?? locations.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Weighted Pathways</p>
          <p className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
            {stats?.totalPaths ?? paths.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Registered Users</p>
          <p className="mt-1 text-2xl font-bold font-mono-tabular text-blue-700">
            {stats?.totalUsers ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Calculated Routes</p>
          <p className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
            {stats?.totalNavigations ?? adminHistory.length}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg border text-sm flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
        <button
          type="button"
          onClick={() => setActiveTab('locations')}
          className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'locations'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Campus Locations ({locations.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('paths')}
          className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'paths'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Pathways Graph ({paths.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'history'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Navigation Logs ({adminHistory.length})
        </button>
      </div>

      {/* TAB 1: LOCATIONS CRUD */}
      {activeTab === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveLocation}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingLocId ? 'Edit Campus Location' : 'Add New Location'}
              </h2>
              {editingLocId && (
                <button
                  type="button"
                  onClick={resetLocationForm}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location Name
              </label>
              <input
                type="text"
                required
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="e.g., Robotics Innovation Center"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Code</label>
                <input
                  type="text"
                  required
                  value={locCode}
                  onChange={(e) => setLocCode(e.target.value)}
                  placeholder="ROB-01"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={locCategory}
                  onChange={(e) => setLocCategory(e.target.value as LocationCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {LOCATION_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={locLat}
                  onChange={(e) => setLocLat(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={locLng}
                  onChange={(e) => setLocLng(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                required
                value={locDesc}
                onChange={(e) => setLocDesc(e.target.value)}
                placeholder="Brief summary of departments and rooms inside..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amenities (comma separated)
              </label>
              <input
                type="text"
                value={locFacilities}
                onChange={(e) => setLocFacilities(e.target.value)}
                placeholder="Elevator, Wi-Fi, Seminar Hall"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Open Hours</label>
                <input
                  type="text"
                  value={locHours}
                  onChange={(e) => setLocHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Floors</label>
                <input
                  type="number"
                  min="1"
                  value={locFloors}
                  onChange={(e) => setLocFloors(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={locAccessible}
                onChange={(e) => setLocAccessible(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              <span>Step-free wheelchair accessible entrance</span>
            </label>

            <button
              type="submit"
              disabled={savingLoc}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                {savingLoc
                  ? 'Saving...'
                  : editingLocId
                    ? 'Save Location Changes'
                    : 'Add Campus Location'}
              </span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Building</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Coordinates</th>
                    <th className="py-3 px-4">Access</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {locations.map((loc) => (
                    <tr key={loc.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{loc.name}</p>
                        <p className="text-xs text-slate-500 font-mono-tabular">{loc.code}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{loc.category}</td>
                      <td className="py-3 px-4 text-xs font-mono-tabular text-slate-600">
                        {loc.coordinates.lat.toFixed(4)}, {loc.coordinates.lng.toFixed(4)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {loc.isAccessible ? 'Step-Free' : 'Stairs'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleEditLocation(loc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 rounded cursor-pointer mr-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLocation(loc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PATHWAYS CRUD */}
      {activeTab === 'paths' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreatePath}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
          >
            <h2 className="text-base font-bold text-slate-900">Add Weighted Pathway Edge</h2>
            <p className="text-xs text-slate-500">
              Connect two campus nodes in the adjacency list so Dijkstra&apos;s algorithm can route
              between them.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">From Node</label>
              <select
                value={pathFrom}
                onChange={(e) => setPathFrom(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">To Node</label>
              <select
                value={pathTo}
                onChange={(e) => setPathTo(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Distance (m)
                </label>
                <input
                  type="number"
                  min="5"
                  required
                  value={pathDistance}
                  onChange={(e) => setPathDistance(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pathway Type
                </label>
                <select
                  value={pathType}
                  onChange={(e) => setPathType(e.target.value as PathwayType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {PATHWAY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Surface Note
              </label>
              <input
                type="text"
                value={pathNote}
                onChange={(e) => setPathNote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={pathBidirectional}
                onChange={(e) => setPathBidirectional(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              <span>Bidirectional (two-way walkway)</span>
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={pathAccessible}
                onChange={(e) => setPathAccessible(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              <span>Wheelchair / step-free accessible</span>
            </label>

            <button
              type="submit"
              disabled={savingPath}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{savingPath ? 'Connecting...' : 'Add Pathway Edge'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Connected Nodes</th>
                    <th className="py-3 px-4 text-right">Weight</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Accessible</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paths.map((edge) => (
                    <tr key={edge.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {locNameMap.get(edge.fromLocation) ?? edge.fromLocation}{' '}
                        {edge.isBidirectional ? '↔' : '→'}{' '}
                        {locNameMap.get(edge.toLocation) ?? edge.toLocation}
                        {edge.surfaceNote && (
                          <span className="block text-xs text-slate-500 font-normal">
                            {edge.surfaceNote}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                        {edge.distance} m
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 capitalize">
                        {edge.pathwayType.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleTogglePathAccessibility(edge)}
                          className={`text-xs font-semibold cursor-pointer ${
                            edge.isAccessible ? 'text-teal-700' : 'text-amber-700'
                          }`}
                        >
                          {edge.isAccessible ? 'Step-Free' : 'Stairs'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeletePath(edge.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: NAVIGATION HISTORY LOGS */}
      {activeTab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {adminHistory.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No route calculations have been recorded yet. Run a search on the Campus Navigator
              to populate this log.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Start → Destination</th>
                    <th className="py-3 px-4">Computed Path</th>
                    <th className="py-3 px-4 text-right">Distance</th>
                    <th className="py-3 px-4 text-right">Walk Time</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adminHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 text-slate-800">
                        <p className="font-medium">{item.userName || 'Guest'}</p>
                        {item.userEmail && (
                          <p className="text-xs text-slate-500">{item.userEmail}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {item.startLocationName} → {item.endLocationName}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {item.pathNodes.join(' → ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-blue-700">
                        {item.totalDistance} m
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-slate-700">
                        {item.estimatedTimeMinutes} min
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 font-mono-tabular whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
