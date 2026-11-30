import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import CitizenView from './pages/CitizenView';
import OfficerDashboard from './pages/OfficerDashboard';
import CitizenLogin from './pages/CitizenLogin';
import OfficerLogin from './pages/OfficerLogin';
import { CITIES } from './data/seedData';
import { subscribeToIssues } from './services/civicStore';
import { AuthProvider, useAuth } from './context/AuthContext';

// Page background per city (files live in /public). Cities without a photo
// (Ranchi, "All") use the village background.
const CITY_BACKGROUNDS = [
  ['default', '/village-bg-soft.jpg'],
  ['Kolkata', '/bg-kolkata.jpg'],
  ['Patna', '/bg-patna.jpg'],
  ['Haldia', '/bg-haldia.jpg'],
  ['Ranchi', '/bg-ranchi.jpg'],
  ['all', '/Eastern-cities-bg.jpg'],
];
const CITY_BG_KEYS = CITY_BACKGROUNDS.map(([key]) => key);

function RootRedirect() {
  const { currentUser, loading } = useAuth();
  if (loading) return null;
  if (currentUser?.role === 'officer') return <Navigate to="/dashboard" replace />;
  if (currentUser?.role === 'citizen') return <Navigate to="/citizen" replace />;
  return <Navigate to="/login" replace />;
}

function AppShell() {
  const [issues, setIssues] = useState([]);
  const [selectedCity, setSelectedCity] = useState('Kolkata');
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('nagarseva_theme') || 'light';
    }
    return 'light';
  });

  const location = useLocation();
  const isAuthPage =
    location.pathname === '/login' || location.pathname === '/officer-login';
  const bgKey = CITY_BG_KEYS.includes(selectedCity) ? selectedCity : 'default';

  useEffect(() => {
    document.body.classList.toggle('app-page', !isAuthPage);
  }, [isAuthPage]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('nagarseva_theme', theme);
  }, [theme]);

  useEffect(() => {
    const unsubscribe = subscribeToIssues(
      (data) => setIssues(data),
      (err) => console.error('Subscription error:', err)
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent transition-colors duration-200">
      {/* City background: all photos stacked, only the selected one is visible,
          so switching cities cross-fades smoothly (opacity is GPU-cheap). */}
      {!isAuthPage && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none"
          style={{ zIndex: -2 }}
        >
          {CITY_BACKGROUNDS.map(([key, src]) => (
            <div
              key={key}
              className="absolute inset-0 bg-cover bg-center transition-opacity duration-700"
              style={{ backgroundImage: `url(${src})`, opacity: key === bgKey ? 0.9 : 0 }}
            />
          ))}
        </div>
      )}

      <Navbar
        selectedCity={selectedCity}
        onCityChange={setSelectedCity}
        cities={CITIES}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<CitizenLogin />} />
          <Route path="/officer-login" element={<OfficerLogin />} />
          <Route
            path="/citizen"
            element={
              <ProtectedRoute allowedRole="citizen" redirectTo="/login">
                <CitizenView
                  issues={issues}
                  selectedCity={selectedCity}
                  onCityChange={setSelectedCity}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRole="officer" redirectTo="/officer-login">
                <OfficerDashboard
                  issues={issues}
                  selectedCity={selectedCity}
                  onCityChange={setSelectedCity}
                />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
