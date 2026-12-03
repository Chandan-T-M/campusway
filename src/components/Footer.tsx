import type { AppPage } from './Navbar.tsx';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-100">
          <div>
            <p className="font-display text-base font-bold text-slate-900">
              PESITM CampusWay
            </p>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-sm">
              Campus Navigation and Route Optimization System for PES Institute of Technology and
              Management (PESITM), Shivamogga, Karnataka — powered by weighted graph modeling and
              Dijkstra&apos;s shortest-path algorithm.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">Navigation</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('navigator')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Interactive Campus Map
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('facilities')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Campus Facilities Directory
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  About PESITM &amp; Algorithm
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Contact Campus Office
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">PESITM Campus Address</p>
            <p className="mt-3 text-sm text-slate-600">
              NH 206, Sagar Road, Kote Gangur, Shivamogga, Karnataka – 577204
            </p>
            <p className="mt-1 text-sm text-slate-600">principal_pesitm@pes.edu</p>
            <p className="mt-1 text-sm text-slate-600 font-mono-tabular">
              +91 81470 53063 · 08182-640733
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} PES Institute of Technology and Management,
            Shivamogga. CampusWay Navigation.
          </p>
          <p>49-Acre Campus · OpenStreetMap · Dijkstra Shortest-Path Engine</p>
        </div>
      </div>
    </footer>
  );
}
