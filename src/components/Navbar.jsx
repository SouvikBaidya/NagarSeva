import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CloudSun,
  Sparkles,
  Clock,
  Sun,
  Moon,
  LogOut,
  User,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { LogoMark } from './NagarLensLogo';

export default function Navbar({
  selectedCity,
  onCityChange,
  cities,
  theme,
  onToggleTheme,
}) {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [istTime, setIstTime] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setIstTime(
        now.toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    };
    updateClock();
    const id = setInterval(updateClock, 30000);
    return () => clearInterval(id);
  }, []);

  const handleLogout = async () => {
    const wasOfficer = currentUser?.role === 'officer';
    await logout();
    navigate(wasOfficer ? '/officer-login' : '/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-50/85 dark:bg-slate-950/80 backdrop-blur-md border-b border-white/40 dark:border-white/10 shadow-md transition-colors duration-200">
      {/* Slim Civic Utility Top Bar */}
      <div className="bg-[#0F3D22] text-amber-100 text-[11px] px-3 sm:px-6 py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
            Eastern Civic Grid · WB · BR · JH
          </span>
          <span className="hidden sm:inline text-white/30">|</span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-amber-100/90">
            <CloudSun className="w-3.5 h-3.5 text-amber-300" />
            28°C · Monsoon Drain Watch Active
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1 text-amber-100/90">
            <Clock className="w-3 h-3" />
            {istTime || '22:15'} IST
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              isFirebaseConfigured
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
            }`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            {isFirebaseConfigured ? 'Firebase Live' : 'Demo Mode'}
          </span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
        <Link
          to={currentUser?.role === 'officer' ? '/dashboard' : '/citizen'}
          className="flex items-center gap-3 group shrink-0"
        >
          <div className="flex items-center gap-2">
            <LogoMark gid="nl-nav" className="w-11 h-8 shrink-0 group-hover:scale-105 transition-transform" />
            <span className="font-display font-extrabold text-lg sm:text-xl tracking-tight">
              <span className="text-[#14532d] dark:text-white">Nagar</span>
              <span className="text-emerald-500 dark:text-emerald-400">Lens</span>
            </span>
          </div>
          <span className="hidden lg:block h-9 w-px bg-slate-300 dark:bg-white/20" />
          <div className="hidden lg:block leading-tight">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Smart Civic & Fare Accountability
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Kolkata · Haldia · Patna · Ranchi
            </p>
          </div>
        </Link>

        {/* Authenticated User Badge & Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {currentUser && cities && onCityChange && (
            <div className="relative hidden md:block">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 pointer-events-none" />
              <select
              aria-label="Select City"
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value)}
              className="text-xs font-medium bg-white/70 dark:bg-white/10 border border-slate-300/70 dark:border-white/20 rounded-full pl-8 pr-3 py-2 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              </select>
            </div>
          )}

          {currentUser && (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                currentUser.role === 'officer'
                  ? 'bg-slate-900 text-white border-slate-800 dark:bg-emerald-950/80 dark:border-emerald-700 dark:text-emerald-200'
                  : 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-200'
              }`}
            >
              {currentUser.role === 'officer' ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate max-w-37.5 sm:max-w-55">
                    Officer: {currentUser.ward || currentUser.city}
                  </span>
                </>
              ) : (
                <>
                  <User className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500 dark:fill-emerald-400 dark:text-emerald-400 shrink-0" />
                  <span className="truncate max-w-32.5 sm:max-w-50">
                    Citizen: {currentUser.name}
                  </span>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-full bg-amber-100/80 dark:bg-white/10 hover:bg-amber-200 dark:hover:bg-white/20 text-clay dark:text-amber-300 border border-amber-300/60 dark:border-white/20 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {currentUser && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-full bg-red-50 hover:bg-red-100 dark:bg-red-950/50 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-bold cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
