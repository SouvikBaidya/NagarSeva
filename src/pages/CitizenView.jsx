import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import {
  Droplets,
  AlertOctagon,
  Toilet,
  Car,
  CheckCircle2,
  MapPin,
  Clock,
  ShieldAlert,
  AlertTriangle,
  ClipboardList,
  Sparkles,
  Maximize2,
  Minimize2,
  ArrowRight,
  Bell,
  Eye,
  FileText,
  Megaphone,
  ShieldCheck,
} from 'lucide-react';
import { CITIES, VERIFIED_AMENITIES } from '../data/seedData';
import {
  MapViewportController,
  createAmenityMarkerIcon,
  createIssueMarkerIcon,
} from '../components/MapHelpers';
import CitizenReportDrawer from '../components/CitizenReportDrawer';
import { LogoMark } from '../components/NagarLensLogo';
import { useAuth } from '../context/AuthContext';
import { subscribeToCitizenIssues } from '../services/civicStore';

// Scroll-wheel zoom only works when the map is maximized, so scrolling the
// page never zooms the map by accident. On touch screens, one-finger drag
// is also disabled while compact so the page can still be scrolled.
function MapInteractionController({ expanded }) {
  const map = useMap();

  useEffect(() => {
    const isTouch =
      typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

    if (expanded) {
      map.scrollWheelZoom.enable();
      map.dragging.enable();
    } else {
      map.scrollWheelZoom.disable();
      if (isTouch) map.dragging.disable();
      else map.dragging.enable();
    }

    const t = setTimeout(() => map.invalidateSize(), 50);
    return () => clearTimeout(t);
  }, [expanded, map]);

  return null;
}

// City photos for the hero banner (files live in /public). Cities without a
// photo (Ranchi, "All") fall back to the village image.
const HERO_IMAGES = {
  Kolkata: '/hero-kolkata.jpg',
  Patna: '/hero-patna.jpg',
  Haldia: '/hero-haldia.jpg',
  Ranchi: '/hero-ranchi.jpg',
  all: '/Eastern-cities-hero.jpg',
  
};
const HERO_LAYERS = [
  ['default', '/village-bg.jpg'],
  ['Kolkata', HERO_IMAGES.Kolkata],
  ['Patna', HERO_IMAGES.Patna],
  ['Haldia', HERO_IMAGES.Haldia],
  ['Ranchi', HERO_IMAGES.Ranchi],
  ['all', HERO_IMAGES.all],
];

const HEX_CLIP = 'polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)';

const TABS = [
  {
    id: 'amenities',
    label: 'Verified Washrooms & Official Parking Rates',
    shortLabel: 'Washrooms & Parking',
    icon: Car,
  },
  {
    id: 'report',
    label: 'Report Civic Issue',
    shortLabel: 'Report Issue',
    icon: Megaphone,
  },
  {
    id: 'monsoon',
    label: 'Monsoon Drain & Flood Watch',
    shortLabel: 'Monsoon Watch',
    icon: Eye,
  },
  {
    id: 'my_reports',
    label: 'My Reports',
    shortLabel: 'My Reports',
    icon: FileText,
  },
];

export default function CitizenView({ issues, selectedCity, onCityChange }) {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('amenities');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [myReports, setMyReports] = useState([]);
  const [mapExpanded, setMapExpanded] = useState(false);
  const heroKey = HERO_IMAGES[selectedCity] ? selectedCity : 'default';

  // While the map is maximized: lock page scroll and let Esc close it
  useEffect(() => {
    if (!mapExpanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setMapExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mapExpanded]);

  useEffect(() => {
    if (!currentUser?.uid) return;
    const unsub = subscribeToCitizenIssues(
      currentUser.uid,
      (items) => setMyReports(items),
      (err) => console.error('My reports error:', err)
    );
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [currentUser?.uid]);

  const cityConfig = useMemo(() => {
    return CITIES.find((c) => c.id === selectedCity) || CITIES[1];
  }, [selectedCity]);

  const filteredAmenities = useMemo(() => {
    if (selectedCity === 'all') return VERIFIED_AMENITIES;
    return VERIFIED_AMENITIES.filter((a) => a.city === selectedCity);
  }, [selectedCity]);

  const cityIssues = useMemo(() => {
    if (selectedCity === 'all') return issues;
    return issues.filter((i) => i.city === selectedCity);
  }, [issues, selectedCity]);

  const filteredIssues = useMemo(() => {
    if (activeTab === 'monsoon') {
      return cityIssues.filter(
        (i) => i.category === 'drain_chokepoint' || i.category === 'waterlogging'
      );
    }
    return cityIssues;
  }, [cityIssues, activeTab]);

  const stats = useMemo(() => {
    const openCount = cityIssues.filter((i) => i.status !== 'resolved').length;
    const criticalCount = cityIssues.filter(
      (i) => i.severity === 'critical' && i.status !== 'resolved'
    ).length;
    const monsoonCount = cityIssues.filter(
      (i) =>
        (i.category === 'drain_chokepoint' || i.category === 'waterlogging') &&
        i.status !== 'resolved'
    ).length;
    return {
      openCount,
      criticalCount,
      monsoonCount,
      myReportsCount: myReports.length,
      amenitiesCount: filteredAmenities.length,
    };
  }, [cityIssues, filteredAmenities, myReports]);

  const kpiCards = [
    {
      key: 'amenities',
      tab: 'amenities',
      Icon: MapPin,
      Deco: Toilet,
      tag: 'Map',
      value: stats.amenitiesCount,
      title: 'Washrooms & Parking',
      sub: 'Official municipal rates',
      card: 'border-emerald-400/70 from-emerald-600/80 via-emerald-800/80 to-emerald-950/90 shadow-[0_0_24px_rgba(16,185,129,0.28)]',
      chip: 'bg-emerald-400/25 text-emerald-200',
      tagColor: 'text-emerald-300',
    },
    {
      key: 'monsoon',
      tab: 'monsoon',
      Icon: Bell,
      Deco: Droplets,
      tag: 'Watch',
      value: stats.monsoonCount,
      title: 'Monsoon Chokepoints',
      sub: 'Drain & flood alerts',
      card: 'border-amber-400/70 from-amber-600/80 via-amber-800/80 to-amber-950/90 shadow-[0_0_24px_rgba(245,158,11,0.28)]',
      chip: 'bg-amber-400/25 text-amber-200',
      tagColor: 'text-amber-300',
    },
    {
      key: 'report',
      tab: 'report',
      Icon: AlertTriangle,
      Deco: AlertTriangle,
      tag: 'Report',
      value: stats.criticalCount,
      title: 'Critical Hazards',
      sub: `${stats.openCount} active city issues`,
      card: 'border-rose-400/60 from-rose-700/80 via-rose-900/80 to-rose-950/90 shadow-[0_0_24px_rgba(244,63,94,0.25)]',
      chip: 'bg-rose-400/25 text-rose-200',
      tagColor: 'text-rose-300',
    },
    {
      key: 'my_reports',
      tab: 'my_reports',
      Icon: ClipboardList,
      Deco: ClipboardList,
      tag: 'Track',
      value: stats.myReportsCount,
      title: 'My Submitted Reports',
      sub: 'Live status & After-photos',
      card: 'border-indigo-400/60 from-indigo-600/80 via-indigo-800/80 to-indigo-950/90 shadow-[0_0_24px_rgba(99,102,241,0.28)]',
      chip: 'bg-indigo-400/25 text-indigo-200',
      tagColor: 'text-indigo-300',
    },
  ];

  const handleTabClick = (tabId, scrollToMap = false) => {
    setActiveTab(tabId);
    setMapExpanded(false);
    setDrawerOpen(tabId === 'report');
    if (scrollToMap) {
      const el = document.getElementById('civic-map-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex flex-col bg-transparent transition-colors duration-200">
      {/* 1. Citizen Civic Overview Dashboard */}
      <section className="px-3 sm:px-6 pt-3">
        <div className="max-w-6xl mx-auto space-y-3">
          {/* Hero: brand + city photo with a curved glossy edge */}
          <div className="relative overflow-hidden rounded-[28px] border border-emerald-300/25 bg-linear-to-br from-[#031F16] via-[#05402B] to-[#0B6B45] shadow-2xl text-white">
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(60% 90% at 0% 100%, rgba(74,222,128,0.30), transparent 60%), radial-gradient(40% 60% at 55% 0%, rgba(255,255,255,0.10), transparent 70%)',
              }}
            />

            <div
              className="absolute inset-y-0 right-0 w-full lg:w-[58%] overflow-hidden pointer-events-none opacity-35 lg:opacity-100 lg:border-l lg:border-y border-white/25 lg:[border-radius:18%_0_0_18%/50%_0_0_50%]"
            >
              {HERO_LAYERS.map(([key, src]) => (
                <img
                  key={key}
                  src={src}
                  alt=""
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                    key === heroKey ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              ))}
              <div className="absolute inset-y-0 left-0 w-1/4 bg-linear-to-r from-[#05402B]/70 to-transparent" />

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 hidden lg:flex items-center gap-2 pointer-events-auto">
                {['all','Kolkata', 'Patna', 'Haldia', 'Ranchi'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    /*aria-label={`Show ${c}`} */
                    aria-label={`Show ${c === 'all' ? 'All Eastern Cities' : c}`}
                    onClick={() => onCityChange(c)}
                    className={`rounded-full transition-all cursor-pointer ${
                      heroKey === c
                        ? 'w-3 h-2 bg-emerald-400'
                        : 'w-2 h-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="relative z-10 max-w-xl px-5 sm:px-8 py-6 sm:py-8 space-y-3">
              <div className="flex items-center gap-3">
                <LogoMark gid="nl-hero" className="w-16 h-12 sm:w-20 sm:h-14 shrink-0" />
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-none">
                  Nagar<span className="text-emerald-400">Lens</span>
                </h1>
              </div>
              <p className="font-display text-lg sm:text-xl font-semibold text-emerald-300">
                Smart Civic & Fare Accountability
              </p>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed max-w-md">
                Explore verified washrooms and official parking rates, monitor monsoon drain
                chokepoints, raise complaints in Bengali, Hindi, or English, and track your
                submitted tickets in real time.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleTabClick('report', true)}
                  className="inline-flex items-center gap-2 bg-white text-[#14532d] hover:bg-emerald-50 text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Raise Complaint
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleTabClick('my_reports', true)}
                  className="inline-flex items-center gap-2 border border-white/50 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-full transition-all cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  My Reports ({stats.myReportsCount})
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 4 Citizen Dashboard KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {kpiCards.map(({ key, tab, Icon, Deco, tag, value, title, sub, card, chip, tagColor }) => (
              <button
                key={key}
                type="button"
                onClick={() => handleTabClick(tab, true)}
                className={`relative overflow-hidden text-left rounded-2xl p-4 border bg-linear-to-br text-white shadow-lg hover:-translate-y-1 transition-all cursor-pointer ${card}`}
              >
                <Deco
                  aria-hidden="true"
                  className="absolute -bottom-3 -right-3 w-24 h-24 text-white/10 pointer-events-none"
                />
                <div className="relative z-10">
                  <div className="flex items-start justify-between">
                    <span
                      className={`w-11 h-11 flex items-center justify-center ${chip}`}
                      style={{ clipPath: HEX_CLIP }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${tagColor}`}>
                      {tag} →
                    </span>
                  </div>
                  <p className="font-display text-3xl font-extrabold mt-2 leading-none">{value}</p>
                  <p className="text-sm font-semibold mt-1">{title}</p>
                  <p className="text-[11px] text-white/70 mt-0.5">{sub}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Interactive Map / My Reports Section */}
      <section
        id="civic-map-section"
        className="relative w-full bg-transparent mt-3"
      >
        {/* Top Filter Tabs */}
        <div className="sticky top-[88px] sm:top-[96px] z-20 px-3 sm:px-6 pt-3 pointer-events-none">
          <div className="max-w-6xl mx-auto space-y-2.5">
            <div className="pointer-events-auto glass-card p-1.5 rounded-2xl grid grid-cols-2 md:grid-cols-4 gap-1.5 md:gap-0 md:divide-x md:divide-slate-300/50 dark:md:divide-white/10">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabClick(tab.id, false)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      isActive ? 'justify-between' : 'justify-center'
                    } ${
                      isActive
                        ? 'bg-linear-to-r from-emerald-500 to-green-500 text-white ring-1 ring-emerald-300/40 shadow-[0_0_20px_rgba(16,185,129,0.55)]'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      />
                      <span className="truncate">{tab.shortLabel}</span>
                    </span>
                    {isActive && <ArrowRight className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {activeTab !== 'my_reports' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-1">
                  {CITIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onCityChange(c.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shadow-xs ${
                        selectedCity === c.id
                          ? 'bg-emerald-500/90 text-white border-emerald-300/60 shadow-[0_0_14px_rgba(16,185,129,0.5)]'
                          : 'bg-slate-900/70 backdrop-blur-sm text-white border-white/15 hover:border-emerald-400'
                      }`}
                    >
                      {c.id === 'all' ? 'All WB·BR·JH' : c.id}
                    </button>
                  ))}
                </div>

                {activeTab === 'monsoon' && (
                  <div className="pointer-events-auto bg-slate-900/95 text-white px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-lg">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    <span>{stats.monsoonCount} Active Drain/Flood Chokepoints</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* My Reports Tab (Scoped to citizenUid == currentUser.uid) */}
        {activeTab === 'my_reports' ? (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                  My Submitted Civic Reports
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live updates from your Municipal Ward Officer (scoped to your account).
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleTabClick('report', false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer self-start"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                New Complaint
              </button>
            </div>

            {myReports.length === 0 ? (
              <div className="glass-card rounded-3xl p-10 text-center space-y-3">
                <ClipboardList className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="font-display font-bold text-slate-800 dark:text-white">
                  No reports submitted yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  When you submit a civic issue under “Report Civic Issue”, it will appear here
                  with live status updates and the officer’s After-resolution photo.
                </p>
                <button
                  type="button"
                  onClick={() => handleTabClick('report', false)}
                  className="px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Raise Your First Complaint
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myReports.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="glass-card rounded-3xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                        {ticket.id}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                            ticket.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                              : ticket.status === 'in_progress'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {ticket.status === 'in_progress' ? 'In Progress' : ticket.status}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            ticket.severity === 'critical'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-200'
                              : ticket.severity === 'high'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200'
                          }`}
                        >
                          {ticket.severity}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {ticket.englishSummary}
                    </p>

                    {ticket.citizenNote && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">
                        “{ticket.citizenNote}”
                      </p>
                    )}

                    {/* Before & Officer's After Resolution Photo */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          Your Photo (Before)
                        </span>
                        {ticket.photoUrl ? (
                          <img
                            src={ticket.photoUrl}
                            alt="Before"
                            className="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                          />
                        ) : (
                          <div className="w-full h-28 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[11px] text-slate-400">
                            No photo attached
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                          Officer Proof (After)
                        </span>
                        {ticket.afterPhotoUrl ? (
                          <img
                            src={ticket.afterPhotoUrl}
                            alt="After resolution"
                            className="w-full h-28 object-cover rounded-xl border border-emerald-300 dark:border-emerald-700"
                          />
                        ) : (
                          <div className="w-full h-28 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-center px-2 text-[11px] text-slate-400">
                            Awaiting ward officer resolution
                          </div>
                        )}
                      </div>
                    </div>

                    {ticket.resolutionNote && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          <strong>Officer Note:</strong> {ticket.resolutionNote}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-500" />
                        {ticket.ward} · {ticket.city}
                      </span>
                      <span className="font-mono">#{ticket.geohash?.slice(0, 7)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Interactive OpenStreetMap */
          <div
            className={`mx-auto overflow-hidden isolate shadow-2xl ${
              mapExpanded
                ? 'fixed inset-0 z-50 w-full h-full rounded-none border-0 bg-slate-900'
                : 'relative z-0 mt-3 w-[calc(100%-1.5rem)] sm:w-[calc(100%-3rem)] max-w-6xl h-[320px] sm:h-[360px] rounded-3xl border border-white/30'
            }`}
          >
            <MapContainer
              center={cityConfig.center}
              zoom={cityConfig.zoom}
              className="w-full h-full"
              zoomControl={false}
              scrollWheelZoom={false}
              preferCanvas
              zoomSnap={0.5}
              zoomDelta={0.5}
              wheelPxPerZoomLevel={100}
              wheelDebounceTime={30}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                keepBuffer={4}
                updateWhenZooming={false}
              />
              <MapViewportController center={cityConfig.center} zoom={cityConfig.zoom} />
              <MapInteractionController expanded={mapExpanded} />
              <ZoomControl position="bottomright" />

              {activeTab === 'amenities' &&
                filteredAmenities.map((item) => (
                  <Marker
                    key={item.id}
                    position={[item.lat, item.lng]}
                    icon={createAmenityMarkerIcon(item.type)}
                  >
                    <Popup>
                      <div className="p-3.5 space-y-2 bg-white dark:bg-slate-900">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              item.type === 'parking'
                                ? 'bg-slate-900 text-white dark:bg-slate-700'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                            }`}
                          >
                            {item.type === 'parking' ? (
                              <Car className="w-3 h-3" />
                            ) : (
                              <Toilet className="w-3 h-3" />
                            )}
                            {item.type === 'parking' ? 'Official Parking' : 'Verified Washroom'}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3" /> {item.cleanlinessScore}/5
                          </span>
                        </div>

                        <div>
                          <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white leading-snug">
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.ward} · {item.city}, {item.state}
                          </p>
                        </div>

                        <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                          {item.rateLabel}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {item.hours}
                          </span>
                          <span className="font-mono text-[10px]">#{item.geohash.slice(0, 7)}</span>
                        </div>

                        {item.type === 'parking' && (
                          <button
                            type="button"
                            onClick={() => handleTabClick('report', false)}
                            className="w-full py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-bold cursor-pointer transition-colors"
                          >
                            Flag Overcharge Here
                          </button>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                ))}

              {(activeTab === 'report' || activeTab === 'monsoon') &&
                filteredIssues.map((issue) => (
                  <Marker
                    key={issue.id}
                    position={[issue.lat, issue.lng]}
                    icon={createIssueMarkerIcon(issue.severity, issue.status)}
                  >
                    <Popup>
                      <div className="bg-white dark:bg-slate-900 overflow-hidden">
                        {issue.photoUrl && (
                          <img
                            src={issue.photoUrl}
                            alt={issue.englishSummary}
                            className="w-full h-28 object-cover"
                          />
                        )}
                        <div className="p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                issue.status === 'resolved'
                                  ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                                  : issue.severity === 'critical'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-200'
                                  : issue.severity === 'high'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200'
                              }`}
                            >
                              {issue.status === 'resolved' ? 'Resolved' : issue.severity}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              #{issue.geohash?.slice(0, 7)}
                            </span>
                          </div>

                          <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                            {issue.englishSummary}
                          </p>

                          {issue.citizenNote && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2 rounded-lg border border-slate-100 dark:border-slate-700">
                              “{issue.citizenNote}”
                            </p>
                          )}

                          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-1">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              {issue.ward}
                            </span>
                            <span className="uppercase font-semibold">{issue.status}</span>
                          </div>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
            </MapContainer>

            {/* Cheap dark-mode tint (replaces the heavy CSS filter on map tiles) */}
            <div className="hidden dark:block absolute inset-0 z-[500] pointer-events-none bg-[#0E2016]/25" />

            <button
              type="button"
              onClick={() => setMapExpanded((v) => !v)}
              aria-label={mapExpanded ? 'Close full-screen map' : 'Maximize map'}
              className="absolute top-3 right-3 z-[1000] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur text-slate-800 dark:text-white text-xs font-bold shadow-lg border border-slate-200/80 dark:border-white/20 hover:bg-white dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              {mapExpanded ? (
                <>
                  <Minimize2 className="w-4 h-4" />
                  Close map
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" />
                  Maximize
                </>
              )}
            </button>

            {!mapExpanded && (
              <div className="absolute bottom-3 left-3 z-[1000] px-3 py-1.5 rounded-full bg-black/55 backdrop-blur text-white text-[11px] font-medium pointer-events-none">
                Maximize the map to zoom with your scroll wheel
              </div>
            )}
          </div>
        )}

        {/* Bottom Report Drawer */}
        <CitizenReportDrawer
          isOpen={drawerOpen}
          onToggle={() => setDrawerOpen((prev) => !prev)}
          onClose={() => setDrawerOpen(false)}
          defaultCity={selectedCity}
          mapCenter={cityConfig.center}
          onIssueCreated={() => setActiveTab('my_reports')}
        />
      </section>
    </div>
  );
}
