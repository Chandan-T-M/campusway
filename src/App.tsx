import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer.tsx';
import { type AppPage, Navbar } from './components/Navbar.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { AboutView } from './pages/AboutView.tsx';
import { AdminView } from './pages/AdminView.tsx';
import { AuthView } from './pages/AuthView.tsx';
import { ContactView } from './pages/ContactView.tsx';
import { DashboardView } from './pages/DashboardView.tsx';
import { FacilitiesView } from './pages/FacilitiesView.tsx';
import { HomeView } from './pages/HomeView.tsx';
import { NavigatorView } from './pages/NavigatorView.tsx';
import { ApiClient } from './services/api.ts';
import type { LocationDTO, PathDTO } from './types/campus.ts';

function CampusAppContent() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [locations, setLocations] = useState<LocationDTO[]>([]);
  const [paths, setPaths] = useState<PathDTO[]>([]);

  // Deep-link state for launching Navigator with pre-filled route
  const [navStartId, setNavStartId] = useState<string | undefined>(undefined);
  const [navEndId, setNavEndId] = useState<string | undefined>(undefined);
  const [navAccessibleOnly, setNavAccessibleOnly] = useState<boolean>(false);
  const [navAutoTrigger, setNavAutoTrigger] = useState<number>(0);

  const loadCampusGraph = useCallback(async () => {
    try {
      const [locRes, pathRes] = await Promise.all([
        ApiClient.getLocations(),
        ApiClient.getPaths(),
      ]);
      setLocations(locRes.locations);
      setPaths(pathRes.paths);
    } catch (error) {
      console.error('Failed to load campus graph data:', error);
    }
  }, []);

  useEffect(() => {
    loadCampusGraph();
  }, [loadCampusGraph]);

  const handleNavigate = (page: AppPage) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickRouteTo = (destinationId: string) => {
    const gate = locations.find((l) => l.name.toLowerCase().includes('main gate'));
    setNavStartId(gate?.id ?? locations[0]?.id);
    setNavEndId(destinationId);
    setNavAccessibleOnly(false);
    setNavAutoTrigger((c) => c + 1);
    setCurrentPage('navigator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReplayRoute = (startId: string, endId: string, accessibleOnly: boolean) => {
    setNavStartId(startId);
    setNavEndId(endId);
    setNavAccessibleOnly(accessibleOnly);
    setNavAutoTrigger((c) => c + 1);
    setCurrentPage('navigator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomeView
            locations={locations}
            paths={paths}
            onNavigate={handleNavigate}
            onQuickRouteTo={handleQuickRouteTo}
          />
        )}

        {currentPage === 'navigator' && (
          <NavigatorView
            locations={locations}
            paths={paths}
            initialStartId={navStartId}
            initialEndId={navEndId}
            initialAccessibleOnly={navAccessibleOnly}
            autoCalculateTrigger={navAutoTrigger}
          />
        )}

        {currentPage === 'facilities' && (
          <FacilitiesView
            locations={locations}
            onNavigateToBuilding={handleQuickRouteTo}
          />
        )}

        {currentPage === 'dashboard' && (
          <DashboardView
            locations={locations}
            onNavigate={handleNavigate}
            onReplayRoute={handleReplayRoute}
          />
        )}

        {currentPage === 'admin' && (
          <AdminView
            locations={locations}
            paths={paths}
            onDataChanged={loadCampusGraph}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'about' && <AboutView onNavigate={handleNavigate} />}

        {currentPage === 'contact' && <ContactView />}

        {(currentPage === 'login' || currentPage === 'register') && (
          <AuthView initialMode={currentPage} onNavigate={handleNavigate} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CampusAppContent />
    </AuthProvider>
  );
}
