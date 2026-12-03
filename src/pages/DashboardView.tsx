import { ArrowRight, Clock, History, MapPin, Navigation, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppPage } from '../components/Navbar.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiClient } from '../services/api.ts';
import type { LocationDTO, NavigationHistoryDTO } from '../types/campus.ts';

interface DashboardViewProps {
  locations: LocationDTO[];
  onNavigate: (page: AppPage) => void;
  onReplayRoute: (startId: string, endId: string, accessibleOnly: boolean) => void;
}

export function DashboardView({
  locations,
  onNavigate,
  onReplayRoute,
}: DashboardViewProps) {
  const { user } = useAuth();
  const [history, setHistory] = useState<NavigationHistoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    ApiClient.getMyHistory()
      .then((res) => setHistory(res.history))
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [user]);

  const handleClearHistory = async () => {
    setClearing(true);
    try {
      await ApiClient.clearMyHistory();
      setHistory([]);
    } finally {
      setClearing(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">Student Dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to view your saved campus navigation searches and quickly replay frequent
            routes.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            Sign In to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const mainGate = locations.find((l) => l.name.toLowerCase().includes('main gate'));
  const library = locations.find((l) => l.name.toLowerCase().includes('library'));
  const csDept = locations.find((l) => l.name.toLowerCase().includes('computer science'));
  const auditorium = locations.find((l) => l.name.toLowerCase().includes('prerana'));

  const quickShortcuts = [
    mainGate && library ? { from: mainGate, to: library, label: 'Main Gate → Central Library' } : null,
    mainGate && csDept
      ? { from: mainGate, to: csDept, label: 'Main Gate → CSE Department' }
      : null,
    library && auditorium
      ? { from: library, to: auditorium, label: 'Central Library → Prerana Auditorium' }
      : null,
  ].filter(Boolean) as Array<{ from: LocationDTO; to: LocationDTO; label: string }>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* User Summary Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 capitalize">
            {user.role} Account · {user.department}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-4 py-2 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
            >
              Open Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('navigator')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            <Navigation className="w-4 h-4" />
            <span>New Route Search</span>
          </button>
        </div>
      </div>

      {/* Quick Campus Shortcuts */}
      {quickShortcuts.length > 0 && (
        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-3">
            Frequent Campus Routes
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickShortcuts.map((shortcut) => (
              <button
                key={shortcut.label}
                type="button"
                onClick={() => onReplayRoute(shortcut.from.id, shortcut.to.id, false)}
                className="bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-4 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{shortcut.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Calculate shortest walking route
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-blue-700 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Saved Navigation History */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-blue-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Saved Navigation History</h2>
              <p className="text-xs text-slate-500">
                Routes you have calculated while signed in
              </p>
            </div>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              disabled={clearing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{clearing ? 'Clearing...' : 'Clear History'}</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading your saved routes...</div>
        ) : history.length === 0 ? (
          <div className="p-10 text-center">
            <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-900">No route history yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Calculate a route on the Interactive Navigator and it will automatically be saved
              here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('navigator')}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Plan Your First Route
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Route</th>
                  <th className="py-3 px-4">Waypoints</th>
                  <th className="py-3 px-4 text-right">Distance</th>
                  <th className="py-3 px-4 text-right">Walk Time</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {item.startLocationName} → {item.endLocationName}
                      <span className="block text-xs text-slate-500 font-normal">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs truncate">
                      {item.pathNodes.join(' → ')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                      {item.totalDistance} m
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-700">
                      <Clock className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-slate-400" />
                      {item.estimatedTimeMinutes} min
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {item.accessibleOnly ? 'Step-Free' : 'Standard'}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onReplayRoute(
                            item.startLocationId,
                            item.endLocationId,
                            item.accessibleOnly,
                          )
                        }
                        className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
                      >
                        View on Map
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
