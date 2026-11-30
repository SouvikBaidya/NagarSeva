import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  X,
  IndianRupee,
} from 'lucide-react';
import WardSelector from './WardSelector';
import { getMunicipality, getMunicipalityByCityId } from '../data/wardsData';
import { CITIES, ISSUE_CATEGORIES, SAMPLE_MULTILINGUAL_NOTES } from '../data/seedData';
import { classifyCivicIssue } from '../lib/aiTriage';
import { encodeGeohash } from '../lib/geohash';
import { createCivicIssue } from '../services/civicStore';
import { useAuth } from '../context/AuthContext';

export default function CitizenReportDrawer({
  isOpen,
  onToggle,
  onClose,
  defaultCity,
  mapCenter,
  prefillData,
  onIssueCreated,
}) {
  const { currentUser } = useAuth();
  const initialMuni = getMunicipalityByCityId(defaultCity) || getMunicipality('kolkata');

  const [city, setCity] = useState(initialMuni.cityId);
  const [municipalityId, setMunicipalityId] = useState(initialMuni.id);
  const [municipalityName, setMunicipalityName] = useState(initialMuni.name);
  const [wardNo, setWardNo] = useState(null);
  const [wardArea, setWardArea] = useState('');
  const [ward, setWard] = useState(currentUser?.ward || '');

  const [category, setCategory] = useState('waterlogging');
  const [amountPaid, setAmountPaid] = useState('');
  const [officialRate, setOfficialRate] = useState('');
  const [isOvercharged, setIsOvercharged] = useState(false);

  const [coords, setCoords] = useState({
    lat: mapCenter?.[0] ?? 22.5512,
    lng: mapCenter?.[1] ?? 88.3529,
  });
  const [gpsStatus, setGpsStatus] = useState('ready');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [note, setNote] = useState('');
  const [noteLang, setNoteLang] = useState('bn');
  const [submitting, setSubmitting] = useState(false);
  const [aiFeedback, setAiFeedback] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Apply prefilled overcharge data when triggered from ParkingRateChecker
  useEffect(() => {
    if (!prefillData) return;
    if (prefillData.category) setCategory(prefillData.category);
    if (prefillData.municipalityId) {
      const m = getMunicipality(prefillData.municipalityId);
      if (m) {
        setMunicipalityId(m.id);
        setMunicipalityName(m.name);
        setCity(m.cityId);
      }
    }
    if (prefillData.amountPaid != null) setAmountPaid(String(prefillData.amountPaid));
    if (prefillData.officialRate != null) setOfficialRate(String(prefillData.officialRate));
    setIsOvercharged(Boolean(prefillData.isOvercharged));

    if (prefillData.isOvercharged) {
      setNote(
        `Parking overcharge violation for ${prefillData.vehicleType || 'vehicle'} (${
          prefillData.durationHours || 1
        } hr): Charged ₹${prefillData.amountPaid} against official slab of ₹${
          prefillData.officialRate
        } (₹${prefillData.overchargeAmount} extra).`
      );
    }
  }, [prefillData]);

  useEffect(() => {
    if (defaultCity && defaultCity !== 'all' && !prefillData) {
      setCity(defaultCity);
      const m = getMunicipalityByCityId(defaultCity);
      if (m) {
        setMunicipalityId(m.id);
        setMunicipalityName(m.name);
      }
    }
  }, [defaultCity, prefillData]);

  useEffect(() => {
    if (mapCenter?.[0] && mapCenter?.[1] && gpsStatus !== 'captured') {
      setCoords({
        lat: Number(mapCenter[0].toFixed(6)),
        lng: Number(mapCenter[1].toFixed(6)),
      });
    }
  }, [mapCenter, gpsStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleCaptureGps = () => {
    setErrorMsg('');
    if (!navigator.geolocation) {
      setCoords({ lat: mapCenter[0], lng: mapCenter[1] });
      setGpsStatus('fallback');
      return;
    }

    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsStatus('captured');
      },
      () => {
        setCoords({
          lat: Number((mapCenter?.[0] ?? 22.5512).toFixed(6)),
          lng: Number((mapCenter?.[1] ?? 88.3529).toFixed(6)),
        });
        setGpsStatus('fallback');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleUseSampleNote = (lang) => {
    setNoteLang(lang);
    setNote(SAMPLE_MULTILINGUAL_NOTES[lang]);
  };

  const handleWardSelect = (sel) => {
    const m = getMunicipality(sel.municipalityId);
    if (m) {
      setCity(m.cityId);
      setMunicipalityId(m.id);
      setMunicipalityName(m.name);
    }
    setWardNo(sel.wardNo ?? null);
    setWardArea(sel.wardArea ?? '');
    setWard(
      sel.wardNo
        ? `${m?.shortName || city} Ward ${sel.wardNo}${
            sel.wardArea && sel.wardArea !== `Ward ${sel.wardNo}` ? ` (${sel.wardArea})` : ''
          }`
        : ''
    );
    if (sel.coordinates) {
      setCoords(sel.coordinates);
      setGpsStatus('captured');
    }
  };

  const isParkingCategory = category === 'parking_overcharge' || category === 'overcharge_flag';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!note.trim() && !photoFile) {
      setErrorMsg('Please enter a note (Bengali, Hindi, or English) or attach a site photo.');
      return;
    }

    const paidNum = amountPaid !== '' ? Number(amountPaid) : null;
    const officialNum = officialRate !== '' ? Number(officialRate) : null;
    const computedOvercharge =
      isOvercharged || (paidNum != null && officialNum != null && paidNum > officialNum);

    setSubmitting(true);
    try {
      const cityMeta = CITIES.find((c) => c.id === city);
      const aiResult = await classifyCivicIssue({
        note: note.trim(),
        category,
        imageFile: photoFile,
        city,
        ward: ward.trim() || `${city} Citizen Pin`,
      });

      const created = await createCivicIssue({
        city,
        state: cityMeta?.state || 'West Bengal',
        municipalityId,
        municipalityName,
        wardNo,
        wardArea,
        ward: ward.trim() || `${city} Ward Pin`,
        category: isParkingCategory ? 'parking_overcharge' : category,
        lat: coords.lat,
        lng: coords.lng,
        citizenNote: note.trim(),
        description: note.trim(),
        amountPaid: isParkingCategory ? paidNum : null,
        officialRate: isParkingCategory ? officialNum : null,
        isOvercharged: isParkingCategory ? computedOvercharge : false,
        citizenUid: currentUser?.uid,
        citizenName: currentUser?.name,
        photoFile,
        aiResult,
      });

      setAiFeedback({
        id: created.id,
        severity: created.severity,
        englishSummary: created.englishSummary,
        geohash: created.geohash,
        aiMode: created.aiMode,
      });

      setNote('');
      setAmountPaid('');
      setOfficialRate('');
      setIsOvercharged(false);
      setPhotoFile(null);
      setPhotoPreview(null);
      if (onIssueCreated) onIssueCreated(created);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit civic report.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentGeohash = encodeGeohash(coords.lat, coords.lng);

  // Ensure parking_overcharge is always selectable in category pills
  const categoryOptions = ISSUE_CATEGORIES.some((c) => c.id === 'parking_overcharge')
    ? ISSUE_CATEGORIES
    : [
        ...ISSUE_CATEGORIES.filter((c) => c.id !== 'overcharge_flag'),
        { id: 'parking_overcharge', shortLabel: 'Parking Overcharge', label: 'Parking Overcharge' },
      ];

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none flex justify-center px-2 sm:px-4">
      <div className="pointer-events-auto w-full max-w-2xl glass-card rounded-t-3xl overflow-hidden transition-all duration-300">
        {/* Drawer Handle Header */}
        <div className="w-full px-4 sm:px-5 py-3 bg-linear-to-r from-[#1E6B35]/95 to-[#2F8A42]/90 text-white flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onToggle}
            className="flex-1 flex items-center gap-3 text-left cursor-pointer"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <div>
              <p className="text-sm font-display font-bold leading-tight">
                Report Civic Issue
              </p>
              <p className="text-[11px] text-slate-300">
                GPS + Photo + Bengali / Hindi / English · AI Triage
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3 h-3" />
              AI Logic
            </span>
            <button
              type="button"
              onClick={onToggle}
              aria-label={isOpen ? 'Collapse drawer' : 'Expand drawer'}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 cursor-pointer transition-colors"
            >
              {isOpen ? (
                <ChevronDown className="w-5 h-5 text-slate-300" />
              ) : (
                <ChevronUp className="w-5 h-5 text-emerald-400" />
              )}
            </button>
            {isOpen && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close report drawer"
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Expandable Drawer Body */}
        {isOpen && (
          <form
            onSubmit={handleSubmit}
            className="p-4 sm:p-5 max-h-[75vh] overflow-y-auto space-y-4"
          >
            {aiFeedback && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Ticket {aiFeedback.id} Logged (Check My Reports)
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      aiFeedback.severity === 'critical'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-200'
                        : aiFeedback.severity === 'high'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200'
                    }`}
                  >
                    Severity: {aiFeedback.severity}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong>AI Summary:</strong> {aiFeedback.englishSummary}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  Geohash: {aiFeedback.geohash} · Mode:{' '}
                  {aiFeedback.aiMode === 'firebase_ai_logic'
                    ? 'Firebase AI Logic'
                    : 'Local AI Fallback'}
                </p>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Step 1: GPS & Cascading Municipality/Ward Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    1. GPS Coordinates
                  </span>
                  <button
                    type="button"
                    onClick={handleCaptureGps}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 cursor-pointer"
                  >
                    {gpsStatus === 'locating' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Crosshair className="w-3.5 h-3.5" />
                    )}
                    Capture GPS
                  </button>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 font-mono">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                  </span>
                  <span className="text-[10px] bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded">
                    #{currentGeohash.slice(0, 7)}
                  </span>
                </div>
              </div>

              <div className="sm:col-span-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                <WardSelector
                  defaultMunicipalityId={municipalityId}
                  onChange={handleWardSelect}
                />
              </div>
            </div>

            {/* Step 2: Category Pills */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Issue Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {categoryOptions.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`px-2.5 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm shadow-emerald-500/20'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      <p className="text-xs font-bold leading-tight">{cat.shortLabel}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Parking Overcharge Fare Fields */}
            {isParkingCategory && (
              <div className="p-3.5 rounded-2xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-800/70 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-300">
                  <IndianRupee className="w-3.5 h-3.5" />
                  <span>Parking Fare Overcharge Details</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                      Amount Paid (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      placeholder="e.g. 50"
                      className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                      Official Slab Rate (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={officialRate}
                      onChange={(e) => setOfficialRate(e.target.value)}
                      placeholder="e.g. 20"
                      className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Photo Upload + Multilingual Note */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="sm:col-span-1 flex flex-col items-center justify-center p-3 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-400 bg-slate-50/70 dark:bg-slate-800/60 cursor-pointer transition-colors min-h-[112px]">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Issue preview"
                    className="w-full h-24 object-cover rounded-xl"
                  />
                ) : (
                  <div className="text-center space-y-1">
                    <Camera className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mx-auto" />
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Upload Photo
                    </p>
                    <p className="text-[10px] text-slate-400">Compressed Proof</p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>

              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    3. Note (বাংলা / हिन्दी / English)
                  </span>
                  <div className="flex items-center gap-1">
                    {[
                      { code: 'bn', label: 'বাংলা' },
                      { code: 'hi', label: 'हिन्दी' },
                      { code: 'en', label: 'EN' },
                    ].map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => handleUseSampleNote(l.code)}
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border cursor-pointer transition-colors ${
                          noteLang === l.code
                            ? 'bg-emerald-500 text-white border-emerald-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                        title={`Insert sample ${l.label} note`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Describe the issue in Bengali, Hindi, or English..."
                  className="w-full text-xs sm:text-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-village w-full py-3 rounded-2xl font-display text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running AI Triage & Saving Geohash...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Submit Civic Report
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}