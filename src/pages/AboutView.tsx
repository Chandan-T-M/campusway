import { ArrowRight, Code2, Database, Layers, Map } from 'lucide-react';
import type { AppPage } from '../components/Navbar.tsx';
import { SafeImage } from '../components/SafeImage.tsx';

interface AboutViewProps {
  onNavigate: (page: AppPage) => void;
}

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6">
          <p className="text-sm font-semibold text-blue-700">
            PES Institute of Technology and Management · Shivamogga
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Smart campus wayfinding across PESITM&apos;s 49-acre campus
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Situated along NH 206 Sagar Road in Kote Gangur, Shivamogga, PES Institute of
            Technology and Management (PESITM) hosts undergraduate and postgraduate wings across
            CSE, ISE, ECE, EEE, Mechanical, Civil, AI &amp; Data Science, and MBA alongside the
            Central Library, Prerana Auditorium, and student hostels. CampusWay models these
            buildings as a weighted graph to guide students, faculty, and visitors via the shortest
            walking paths.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => onNavigate('navigator')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <span>Try Route Optimization</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-200 aspect-[16/10] bg-slate-100">
          <SafeImage
            src="/src/assets/images/pesitm_campus_aerial_view.png"
            alt="Aerial view of the 49-acre PES Institute of Technology and Management campus in Shivamogga"
            fallbackTitle="PESITM 49-Acre Campus Aerial View"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <Code2 className="w-5 h-5 text-blue-700" />
          <h2 className="mt-4 text-base font-bold text-slate-900">Adjacency List Graph</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Campus buildings are stored as vertices in a sparse adjacency list map, enabling fast
            neighbor traversal in <span className="font-mono-tabular">O(deg(v))</span>.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <Layers className="w-5 h-5 text-blue-700" />
          <h2 className="mt-4 text-base font-bold text-slate-900">Min-Heap Priority Queue</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            A binary min-heap extracts the closest unvisited building at each step of
            Dijkstra&apos;s algorithm in <span className="font-mono-tabular">O(log V)</span> time.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <Map className="w-5 h-5 text-blue-700" />
          <h2 className="mt-4 text-base font-bold text-slate-900">Leaflet &amp; OpenStreetMap</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Interactive vector markers, compass bearings, Haversine nearby radius calculations, and
            highlighted route polylines render smoothly across desktop and mobile.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <Database className="w-5 h-5 text-blue-700" />
          <h2 className="mt-4 text-base font-bold text-slate-900">Full-Stack Persistence</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Express.js REST APIs backed by Mongoose schemas for Users, Locations, Paths, and
            Navigation History with JWT authentication and admin RBAC.
          </p>
        </div>
      </section>
    </div>
  );
}
