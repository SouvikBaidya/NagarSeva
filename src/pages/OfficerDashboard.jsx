import { useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Droplets,
  Filter,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Wrench,
  IndianRupee,
} from 'lucide-react';
import { CITIES, ISSUE_CATEGORIES } from '../data/seedData';
import { getMunicipalityByCityId } from '../data/wardsData';
import { filterComplaints } from '../lib/complaintFilters';
import { MapViewportController, createIssueMarkerIcon } from '../components/MapHelpers';
import ResolveTicketModal from '../components/ResolveTicketModal';
import ComplaintFilters from '../components/ComplaintFilters';
import { seedKolkataAndHaldiaWards, updateIssueStatus } from '../services/civicStore';

export default function OfficerDashboard({ issues, selectedCity, onCityChange }) {
  const [severityFilter, setSeverityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [wardFilter, setWardFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [resolvingIssue, setResolvingIssue] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');

  const cityScopedIssues = useMemo(() => {
    const muniId =
      selectedCity === 'all' ? 'all' : getMunicipalityByCityId(selectedCity)?.id || 'all';
    return filterComplaints(issues, { municipalityId: muniId });
  }, [issues, selectedCity]);

  const kpis = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayMs = startOfToday.getTime();

    const criticalHazards = cityScopedIssues.filter(
      (i) => i.severity === 'critical' && i.status !== 'resolved'
    ).length;

    const activeDrainChokepoints = cityScopedIssues.filter(
      (i) =>
        (i.category === 'drain_chokepoint' || i.category === 'waterlogging') &&
        i.status !== 'resolved'
    ).length;

    const resolvedToday = cityScopedIssues.filter(
      (i) => i.status === 'resolved' && (!i.resolvedAt || i.resolvedAt >= todayMs)
    ).length;

    return { criticalHazards, activeDrainChokepoints, resolvedToday };
  }, [cityScopedIssues]);

  const filteredQueue = useMemo(() => {
    const muniId =
      selectedCity === 'all' ? 'all' : getMunicipalityByCityId(selectedCity)?.id || 'all';
    const baseFiltered = filterComplaints(issues, {
      municipalityId: muniId,
      wardNo: wardFilter,
      category: categoryFilter,
    });

    return baseFiltered.filter((issue) => {
      if (statusFilter === 'active' && issue.status === 'resolved') return false;
      if (statusFilter === 'resolved' && issue.status !== 'resolved') return false;
      if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hay = `${issue.id} ${issue.ward} ${issue.wardArea || ''} ${issue.city} ${
          issue.englishSummary
        } ${issue.citizenNote}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [issues, selectedCity, wardFilter, categoryFilter, statusFilter, severityFilter, searchTerm]);

  const mapFocus = useMemo(() => {
    if (selectedIssueId) {
      const found = cityScopedIssues.find((i) => i.id === selectedIssueId);
      if (found) return { center: [found.lat, found.lng], zoom: 15 };
    }
    const cityMeta = CITIES.find((c) => c.id === selectedCity) || CITIES[0];
    return { center: cityMeta.center, zoom: cityMeta.zoom };
  }, [selectedIssueId, cityScopedIssues, selectedCity]);

  const filterCategories = useMemo(() => {
    const base = ISSUE_CATEGORIES.filter((c) => c.id !== 'overcharge_flag');
    if (!base.some((c) => c.id === 'parking_overcharge')) {
      base.push({ id: 'parking_overcharge', label: 'Parking Overcharge' });
    }
    return base;
  }, []);

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage('');
    try {
      const count = await seedKolkataAndHaldiaWards();
      setSeedMessage(`Synced ${count} sample ward tickets (Kolkata, Haldia, Patna, Ranchi).`);
    } catch (err) {
      setSeedMessage(err.message || 'Failed to seed ward data.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-92px)] bg-slate-50/80 dark:bg-slate-950 pb-12 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Operations Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              NagarLens · Real-Time Municipal Triage
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Ward Officer Operations Console
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Smart Civic & Fare Accountability
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 hover:bg-slate-800 dark:hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Database className="w-3.5 h-3.5 text-emerald-400 dark:text-white" />
              )}
              Seed Kolkata & Haldia Wards
            </button>
          </div>
        </div>

        {seedMessage && (
          <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
            <span>{seedMessage}</span>
            <button
              type="button"
              onClick={() => setSeedMessage('')}
              className="text-emerald-700 dark:text-emerald-300 font-bold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 3 KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Critical Hazards
              </p>
              <p className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                {kpis.criticalHazards}
              </p>
              <p className="text-[11px] text-red-600 dark:text-red-400 font-medium mt-0.5">
                Immediate ward dispatch
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-500/15 border border-red-100 dark:border-red-500/20 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Active Drain Chokepoints
              </p>
              <p className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                {kpis.activeDrainChokepoints}
              </p>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                Monsoon flood watch
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-100 dark:border-amber-500/20 flex items-center justify-center">
              <Droplets className="w-6 h-6 text-amber-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Resolved Today
              </p>
              <p className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                {kpis.resolvedToday}
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                Verified with After-photo
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-100 dark:border-emerald-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            </div>
          </div>
        </div>

        {/* Split Operations Grid: Live Severity Map + Filterable Triage Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Live Leaflet Map */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col min-h-[420px] lg:h-[640px]">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Live Ward Severity Map ({filteredQueue.length} pins)
              </span>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Critical
                </span>
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> High
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Normal
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> Resolved
                </span>
              </div>
            </div>

            <div className="flex-1 relative">
              <MapContainer
                center={mapFocus.center}
                zoom={mapFocus.zoom}
                className="w-full h-full min-h-[360px]"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapViewportController center={mapFocus.center} zoom={mapFocus.zoom} />

                {filteredQueue.map((issue) => (
                  <Marker
                    key={issue.id}
                    position={[issue.lat, issue.lng]}
                    icon={createIssueMarkerIcon(
                      issue.severity,
                      issue.status,
                      selectedIssueId === issue.id
                    )}
                    eventHandlers={{
                      click: () => setSelectedIssueId(issue.id),
                    }}
                  >
                    <Popup>
                      <div className="p-3 space-y-2 bg-white dark:bg-slate-900">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                            {issue.id}
                          </span>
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
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {issue.englishSummary}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {issue.ward}
                        </p>
                        {issue.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => setResolvingIssue(issue)}
                            className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Resolve Ticket
                          </button>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          </div>

          {/* Filterable Triage Queue */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col lg:h-[640px] overflow-hidden">
            {/* Queue Filters */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Triage Queue</span>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  {[
                    { id: 'active', label: 'Open' },
                    { id: 'resolved', label: 'Resolved' },
                    { id: 'all', label: 'All' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStatusFilter(s.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        statusFilter === s.id
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Real-time Municipality, Ward Number, and Category Filters */}
              <ComplaintFilters
                city={selectedCity}
                onCityChange={(val) => {
                  setSelectedIssueId(null);
                  onCityChange(val);
                }}
                showMunicipality={true}
                wardNo={wardFilter}
                onWardNoChange={setWardFilter}
                category={categoryFilter}
                onCategoryChange={setCategoryFilter}
                categories={filterCategories}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search ward, area, or note..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>

                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
                >
                  <option value="all">All Severities</option>
                  <option value="critical">Critical Only</option>
                  <option value="high">High Only</option>
                  <option value="normal">Normal Only</option>
                </select>
              </div>
            </div>

            {/* Scrollable Queue List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {filteredQueue.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mb-2" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    No matching tickets
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Try adjusting your filters or seed Kolkata & Haldia ward data.
                  </p>
                </div>
              ) : (
                filteredQueue.map((issue) => {
                  const isSelected = selectedIssueId === issue.id;
                  return (
                    <div
                      key={issue.id}
                      onClick={() => setSelectedIssueId(issue.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-400 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {issue.photoUrl && (
                          <img
                            src={issue.photoUrl}
                            alt="Issue"
                            className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                          />
                        )}
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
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
                              <span className="text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full">
                                {issue.category.replace('_', ' ')}
                              </span>
                              {issue.isOvercharged && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full">
                                  <IndianRupee className="w-2.5 h-2.5" />
                                  Paid ₹{issue.amountPaid} (Official ₹{issue.officialRate})
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              #{issue.geohash?.slice(0, 7)}
                            </span>
                          </div>

                          <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                            {issue.englishSummary}
                          </p>

                          {issue.citizenNote && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                              “{issue.citizenNote}”
                            </p>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              {issue.ward} · {issue.city}
                            </span>

                            <div
                              className="flex items-center gap-1.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {(issue.status === 'open' || issue.status === 'pending') && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateIssueStatus(issue.id, 'in_progress', issue.docId)
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Wrench className="w-3 h-3" />
                                  Dispatch
                                </button>
                              )}
                              {issue.status !== 'resolved' ? (
                                <button
                                  type="button"
                                  onClick={() => setResolvingIssue(issue)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Resolve
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                  <Sparkles className="w-3 h-3" /> Verified
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Resolve Ticket Modal */}
      <ResolveTicketModal
        issue={resolvingIssue}
        onClose={() => setResolvingIssue(null)}
        onResolved={() => setResolvingIssue(null)}
      />
    </div>
  );
}