import { ArrowRight, MapPin, Navigation } from 'lucide-react';
import { motion } from 'motion/react';
import type { AppPage } from '../components/Navbar.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import type { LocationDTO, PathDTO } from '../types/campus.ts';

interface HomeViewProps {
  locations: LocationDTO[];
  paths: PathDTO[];
  onNavigate: (page: AppPage) => void;
  onQuickRouteTo: (destinationId: string) => void;
}

export function HomeView({
  locations,
  paths,
  onNavigate,
  onQuickRouteTo,
}: HomeViewProps) {
  const accessiblePathCount = paths.filter((p) => p.isAccessible).length;

  const libraryLoc = locations.find((l) => l.name.toLowerCase().includes('library'));
  const csLabLoc = locations.find((l) => l.name.toLowerCase().includes('computer laboratory'));

  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-semibold text-blue-700 tracking-tight">
                PES Institute of Technology and Management · Shivamogga, Karnataka
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Navigate the 49-acre PESITM Shivamogga campus with shortest-path precision
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Find engineering departments, Central Library, Prerana Auditorium, laboratories, and
                hostel blocks along NH 206 Sagar Road. Every route is calculated dynamically using an
                adjacency-list graph and a min-heap priority queue implementation of Dijkstra&apos;s
                algorithm.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('navigator')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Open Route Navigator</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('facilities')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Browse Campus Facilities</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src="/src/assets/images/pesitm_campus_front.jpg"
                  alt="PES Institute of Technology and Management Shivamogga main entrance and campus front"
                  fallbackTitle="PESITM Shivamogga Campus"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column Campus Metrics Strip */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900">
                {locations.length || 12}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-600">PESITM Campus Landmarks</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900">
                {paths.length || 21}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-600">Weighted Walkway Edges</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-mono-tabular text-blue-700">
                {accessiblePathCount || 18}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-600">Step-Free Accessible Paths</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900">
                49 Acres
              </p>
              <p className="mt-1 text-sm font-medium text-slate-600">NH 206 Sagar Road Campus</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Campus Destinations */}
      <section className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Key Campus Landmarks
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Jump directly into turn-by-turn routing to high-traffic academic centers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('facilities')}
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>View all {locations.length || 10} locations</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col">
              <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                <SafeImage
                  src="/src/assets/images/pesitm_library.jpg"
                  alt="PESITM Central Library reading hall and bookshelves"
                  fallbackTitle="PESITM Central Library"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between bg-white">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Facility · LIB-01 · Step-Free Access
                  </p>
                  <h3 className="mt-1.5 text-xl font-semibold text-slate-900">
                    PESITM Central Library
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Three-floor Information Center featuring engineering textbooks, IEEE &amp;
                    technical journals, digital e-library terminals, and covered arcade access from
                    the Administrative Block.
                  </p>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() =>
                      libraryLoc ? onQuickRouteTo(libraryLoc.id) : onNavigate('navigator')
                    }
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Navigate to Central Library</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col">
              <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                <SafeImage
                  src="/src/assets/images/pesitm_computer_lab.jpg"
                  alt="PESITM Central Computer Laboratory workstations and students"
                  fallbackTitle="PESITM Computer Laboratory"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between bg-white">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Academic · CLAB-01 · Step-Free Access
                  </p>
                  <h3 className="mt-1.5 text-xl font-semibold text-slate-900">
                    Central Computer Laboratory
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    High-speed computing center linked via skyway corridor to the CSE, ISE &amp; AI
                    wing and connected to the Hostel Complex and ECE &amp; Mechanical blocks.
                  </p>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() =>
                      csLabLoc ? onQuickRouteTo(csLabLoc.id) : onNavigate('navigator')
                    }
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Navigate to Computer Lab</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
