import { Link } from 'react-router-dom';
import {
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800/80 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand & Mission */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-xl">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="font-display font-bold text-base text-white tracking-tight">
              NagarLens<span className="text-emerald-400">.</span>
            </span>
          </div>
          <p className="text-xs font-semibold text-emerald-400">
            Smart Civic & Fare Accountability
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">
            Unified urban and civic grid serving municipalities across{' '}
            <strong className="text-slate-200">West Bengal, Bihar, and Jharkhand</strong>.
            Real-time monsoon drain watch, verified public amenities, and AI-assisted ward triage.
          </p>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
            <ShieldAlert className="w-3.5 h-3.5" />
            24×7 Monsoon & Flood Helpline: 1070 / 112
          </div>
        </div>

        {/* Contact Numbers */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-bold text-white tracking-wide uppercase">
            Municipal Helplines
          </h4>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-200 font-semibold">Toll-Free Citizen Grid</p>
                <a href="tel:18003456789" className="hover:text-emerald-400 transition-colors">
                  1800-345-6789 (24×7)
                </a>
              </div>
            </li>
            <li className="flex items-start gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-200 font-semibold">Kolkata (KMC) Control Room</p>
                <a href="tel:+913322861000" className="hover:text-emerald-400 transition-colors">
                  +91 33 2286 1000
                </a>
              </div>
            </li>
            <li className="flex items-start gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-200 font-semibold">Haldia Municipality Desk</p>
                <a href="tel:+913224274285" className="hover:text-emerald-400 transition-colors">
                  +91 3224 274 285
                </a>
              </div>
            </li>
            <li className="flex items-start gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-200 font-semibold">Patna (PMC) & Ranchi (RMC)</p>
                <span>+91 612 220 0634 · +91 651 221 1532</span>
              </div>
            </li>
          </ul>
        </div>

        {/* Office Hours & Support */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-bold text-white tracking-wide uppercase">
            Support & Office Hours
          </h4>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <Mail className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-200 font-semibold">Civic Grievance Email</p>
                <a
                  href="mailto:support@nagarseva-grid.in"
                  className="hover:text-emerald-400 transition-colors"
                >
                  support@nagarseva-grid.in
                </a>
              </div>
            </li>
            <li className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-200 font-semibold">Ward Office Hours</p>
                <span>Mon – Sat · 08:00 AM – 08:00 PM IST</span>
              </div>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-200 font-semibold">Regional Command</p>
                <span>Salt Lake Sector V, Kolkata · West Bengal 700091</span>
              </div>
            </li>
          </ul>
        </div>

        {/* Quick Navigation */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-bold text-white tracking-wide uppercase">
            Quick Access
          </h4>
          <ul className="space-y-2 text-xs text-slate-400">
            <li>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 hover:text-emerald-400 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Citizen Map & Issue Reporter
              </Link>
            </li>
            <li>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 hover:text-emerald-400 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Municipal Ward Officer Console
              </Link>
            </li>
            <li>
              <a
                href="#civic-map-section"
                className="inline-flex items-center gap-1.5 hover:text-emerald-400 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Verified Washrooms & Parking Rates
              </a>
            </li>
            <li>
              <a
                href="#civic-map-section"
                className="inline-flex items-center gap-1.5 hover:text-emerald-400 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Monsoon Drain & Flood Watch
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-slate-900 bg-slate-950/90 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} NagarLens. Smart Civic & Fare Accountability. All rights reserved.</p>
          <p>
            Powered by OpenStreetMap · GeoFire · Cloud Firestore · Firebase AI Logic
          </p>
        </div>
      </div>
    </footer>
  );
}
