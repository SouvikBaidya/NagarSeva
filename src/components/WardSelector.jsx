import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  MUNICIPALITIES,
  getMunicipality,
  getWards,
  nearestMunicipality,
  searchWards,
} from '../data/wardsData';

const MAX_RESULTS = 60;
const MAX_DETECT_DISTANCE_KM = 60;

// Straight-line distance in km (haversine)
function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// "Ward 63 · Park Street", or just "Ward 63" while the area name is not filled in
function wardLabel(w) {
  return w.area === `Ward ${w.wardNo}` ? w.area : `Ward ${w.wardNo} · ${w.area}`;
}

/**
 * Props:
 *  - onChange({ municipalityId, municipalityName, wardNo, wardArea, coordinates })
 *      wardNo / wardArea are null / '' until a ward is chosen.
 *      coordinates is { lat, lng } after "Detect My Location", otherwise null.
 *  - initialMunicipalityId (default 'kolkata')
 *  - initialWardNo (optional)
 */
export default function WardSelector({
  onChange,
  initialMunicipalityId = 'kolkata',
  initialWardNo = null,
}) {
  const [municipalityId, setMunicipalityId] = useState(initialMunicipalityId);
  const [selectedWard, setSelectedWard] = useState(
    () => getWards(initialMunicipalityId).find((w) => w.wardNo === initialWardNo) || null
  );
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [coordinates, setCoordinates] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | locating | detected | far | error
  const [gpsMessage, setGpsMessage] = useState('');

  const boxRef = useRef(null);
  const listRef = useRef(null);

  const municipality = getMunicipality(municipalityId);
  const totalWards = getWards(municipalityId).length;

  const results = useMemo(
    () => searchWards(municipalityId, query),
    [municipalityId, query]
  );
  const visibleResults = results.slice(0, MAX_RESULTS);

  const emit = (mId, ward, coords) => {
    const m = getMunicipality(mId);
    onChange?.({
      municipalityId: mId,
      municipalityName: m?.name ?? '',
      wardNo: ward?.wardNo ?? null,
      wardArea: ward?.area ?? '',
      coordinates: coords ?? null,
    });
  };

  // Close the list when clicking outside
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Keep the highlighted row in view while using arrow keys
  useEffect(() => {
    if (!open || !listRef.current) return;
    listRef.current.children[highlight]?.scrollIntoView({ block: 'nearest' });
  }, [highlight, open]);

  const handleMunicipalityChange = (id) => {
    setMunicipalityId(id);
    setSelectedWard(null);
    setQuery('');
    setHighlight(0);
    emit(id, null, coordinates);
  };

  const handleSelectWard = (ward) => {
    setSelectedWard(ward);
    setQuery('');
    setOpen(false);
    emit(municipalityId, ward, coordinates);
  };

  const handleClearWard = () => {
    setSelectedWard(null);
    setQuery('');
    setHighlight(0);
    emit(municipalityId, null, coordinates);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => Math.min(h + 1, visibleResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && visibleResults[highlight]) {
        e.preventDefault();
        handleSelectWard(visibleResults[highlight]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const handleDetect = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsMessage('Location is not supported in this browser.');
      return;
    }

    setGpsStatus('locating');
    setGpsMessage('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        const nearest = nearestMunicipality(coords.lat, coords.lng);
        setCoordinates(coords);

        if (!nearest) {
          setGpsStatus('error');
          setGpsMessage('Could not match your location to a municipality.');
          return;
        }

        const km = distanceKm(coords.lat, coords.lng, nearest.center[0], nearest.center[1]);
        setMunicipalityId(nearest.id);
        setSelectedWard(null);
        setQuery('');
        setHighlight(0);
        emit(nearest.id, null, coords);

        if (km > MAX_DETECT_DISTANCE_KM) {
          setGpsStatus('far');
          setGpsMessage(
            `You seem to be about ${Math.round(km)} km from ${nearest.shortName}. Please check the municipality and choose your ward.`
          );
        } else {
          setGpsStatus('detected');
          setGpsMessage(`Nearest municipality: ${nearest.name}. Now choose your ward.`);
        }
      },
      (err) => {
        setGpsStatus('error');
        if (err.code === 1) {
          setGpsMessage('Location permission was denied. Allow it in your browser, or pick manually.');
        } else if (err.code === 3) {
          setGpsMessage('Location request timed out. Please try again.');
        } else {
          setGpsMessage('Could not read your location. Please pick manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const inputValue = open ? query : selectedWard ? wardLabel(selectedWard) : '';

  return (
    <div className="space-y-3">
      {/* Step 1: Municipality */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Municipality
        </span>
        <div role="radiogroup" aria-label="Municipality" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MUNICIPALITIES.map((m) => {
            const active = municipalityId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleMunicipalityChange(m.id)}
                className={`px-2.5 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm shadow-emerald-500/20'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <p className="text-xs font-bold leading-tight">{m.shortName}</p>
                <p className={`text-[10px] ${active ? 'text-emerald-50' : 'text-slate-500 dark:text-slate-400'}`}>
                  {m.cityId}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Searchable ward combobox */}
      <div className="space-y-1.5" ref={boxRef}>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Ward ({totalWards} in {municipality?.shortName})
        </label>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            value={inputValue}
            onFocus={() => {
              setOpen(true);
              setQuery('');
              setHighlight(0);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setHighlight(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type ward number or area, e.g. 12 or Lalpur"
            className="w-full text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-16 py-2.5 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {selectedWard && (
              <button
                type="button"
                onClick={handleClearWard}
                aria-label="Clear ward"
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </div>
        </div>

        {open && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            {visibleResults.length === 0 ? (
              <p className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">
                No ward matches “{query}” in {municipality?.shortName}.
              </p>
            ) : (
              <ul ref={listRef} role="listbox" className="max-h-48 overflow-y-auto py-1">
                {visibleResults.map((w, i) => {
                  const isSelected = selectedWard?.wardNo === w.wardNo;
                  return (
                    <li
                      key={w.wardNo}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlight(i)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectWard(w);
                      }}
                      className={`flex items-center justify-between gap-2 px-3 py-2 text-xs sm:text-sm cursor-pointer ${
                        i === highlight
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span className="truncate">{wardLabel(w)}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </li>
                  );
                })}
              </ul>
            )}
            {results.length > MAX_RESULTS && (
              <p className="px-3 py-1.5 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800">
                Showing {MAX_RESULTS} of {results.length}. Keep typing to narrow down.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Step 3: GPS auto-detect */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDetect}
            disabled={gpsStatus === 'locating'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            {gpsStatus === 'locating' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
            Detect My Location
          </button>

          {coordinates && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {coordinates.lat.toFixed(4)}, {coordinates.lng.toFixed(4)}
            </span>
          )}
        </div>

        {gpsMessage && (
          <p
            className={`flex items-start gap-1.5 text-[11px] ${
              gpsStatus === 'error' || gpsStatus === 'far'
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {(gpsStatus === 'error' || gpsStatus === 'far') && (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
            )}
            <span>{gpsMessage}</span>
          </p>
        )}
      </div>
    </div>
  );
}