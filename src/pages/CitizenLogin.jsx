import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Loader2,
  MapPin,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { CITIES } from '../data/seedData';
import { useAuth } from '../context/AuthContext';

export default function CitizenLogin() {
  const { currentUser, registerCitizen, loginCitizen } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Kolkata');
  const [ward, setWard] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (currentUser?.role === 'citizen') {
    return <Navigate to="/citizen" replace />;
  }
  if (currentUser?.role === 'officer') {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        if (!name.trim()) throw new Error('Please enter your full name.');
        await registerCitizen({ name, email, password, city, ward });
      } else {
        await loginCitizen({ email, password });
      }
      navigate('/citizen', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-92px)] flex items-center justify-center px-4 py-10 bg-transparent">
      <div className="w-full max-w-md glass-card rounded-3xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1E6B35]/90 to-[#2F8A42]/80 text-white px-6 py-5 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
            <MapPin className="w-3.5 h-3.5" />
            Citizen Portal · WB · BR · JH
          </div>
          <h1 className="font-display text-xl font-extrabold">
            {mode === 'login' ? 'Sign In to NagarLens' : 'Create Citizen Account'}
          </h1>
          <p className="text-xs text-slate-300">
            Smart Civic & Fare Accountability. Report civic issues, track your ward tickets, and view verified amenities.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 bg-black/10 dark:bg-white/10 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'login'
                  ? 'bg-[#3FA34D] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'register'
                  ? 'bg-[#3FA34D] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-amber-200 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ananya Sen"
                    className="w-full text-sm rounded-xl border border-slate-300/70 dark:border-white/20 bg-white/70 dark:bg-white/10 backdrop-blur-sm px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-amber-200 mb-1">
                      City
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full text-sm rounded-xl border border-slate-300/70 dark:border-white/20 bg-white/70 dark:bg-white/10 backdrop-blur-sm px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    >
                      {CITIES.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-amber-200 mb-1">
                      Ward / Area
                    </label>
                    <input
                      type="text"
                      required
                      value={ward}
                      onChange={(e) => setWard(e.target.value)}
                      placeholder="e.g., KMC Ward 63"
                      className="w-full text-sm rounded-xl border border-slate-300/70 dark:border-white/20 bg-white/70 dark:bg-white/10 backdrop-blur-sm px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-amber-200 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="citizen@example.com"
                className="w-full text-sm rounded-xl border border-slate-300/70 dark:border-white/20 bg-white/70 dark:bg-white/10 backdrop-blur-sm px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-amber-200 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-sm rounded-xl border border-slate-300/70 dark:border-white/20 bg-white/70 dark:bg-white/10 backdrop-blur-sm px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl btn-village text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In as Citizen' : 'Register Citizen Account'}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <Link
              to="/officer-login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Municipal Ward Officer? Official Sign-In →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
