import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Loader2,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MUNICIPALITY_PRESETS = {
  Haldia: {
    ward: 'Haldia Municipality · Ward 14',
    email: 'officer.haldia@wb.gov.in',
  },
  Kolkata: {
    ward: 'KMC Ward 63 (Park Street)',
    email: 'officer.kmc63@wb.gov.in',
  },
  Patna: {
    ward: 'PMC Ward 21 (Kankarbagh)',
    email: 'officer.pmc21@bihar.gov.in',
  },
  Ranchi: {
    ward: 'RMC Ward 16 (Lalpur)',
    email: 'officer.rmc16@jharkhand.gov.in',
  },
};

export default function OfficerLogin() {
  const { currentUser, loginOfficer } = useAuth();
  const navigate = useNavigate();

  const [municipality, setMunicipality] = useState('Haldia');
  const [ward, setWard] = useState(MUNICIPALITY_PRESETS.Haldia.ward);
  const [email, setEmail] = useState(MUNICIPALITY_PRESETS.Haldia.email);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleMunicipalityChange = (nextCity) => {
    setMunicipality(nextCity);
    const preset = MUNICIPALITY_PRESETS[nextCity];
    if (preset) {
      setWard(preset.ward);
      setEmail(preset.email);
    }
  };

  if (currentUser?.role === 'officer') {
    return <Navigate to="/dashboard" replace />;
  }
  if (currentUser?.role === 'citizen') {
    return <Navigate to="/citizen" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginOfficer({
        email,
        password,
        city: municipality,
        ward,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Officer authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-92px)] flex items-center justify-center px-4 py-10 bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden">
        {/* Official Header */}
        <div className="bg-slate-950 text-white px-6 py-5 space-y-1 border-b border-slate-800">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            NagarLens · Municipal Ward Officer Portal
          </div>
          <h1 className="font-display text-xl font-extrabold">
            Official Operations Sign-In
          </h1>
          <p className="text-xs text-slate-300">
            Smart Civic & Fare Accountability. Restricted to authorized municipal engineers and ward triage officers.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Municipality
                </label>
                <select
                  value={municipality}
                  onChange={(e) => handleMunicipalityChange(e.target.value)}
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  <option value="Haldia">Haldia</option>
                  <option value="Kolkata">Kolkata (KMC)</option>
                  <option value="Patna">Patna (PMC)</option>
                  <option value="Ranchi">Ranchi (RMC)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Assigned Ward
                </label>
                <input
                  type="text"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Official Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer.haldia@wb.gov.in"
                className="w-full text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Building2 className="w-4 h-4 text-emerald-400" />
              )}
              Sign In to Ward Console
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              Citizen? Go to Citizen Sign-In →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
