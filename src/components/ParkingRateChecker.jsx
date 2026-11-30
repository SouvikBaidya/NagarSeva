import { useMemo, useState } from 'react';
import { AlertTriangle, Bike, Car, CheckCircle2, IndianRupee, Send } from 'lucide-react';
import { MUNICIPALITIES, getMunicipality } from '../data/wardsData';
import { VEHICLE_TYPES, describeSlab, getOfficialRate } from '../data/parkingRates';

const labelClass =
  'block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5';
const inputClass =
  'w-full text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30';

/**
 * Props:
 *  - defaultMunicipalityId: 'kolkata' | 'haldia' | 'ranchi' | 'patna'
 *  - onReport(payload): called by "Report This Overcharge" with
 *      { category: 'parking_overcharge', municipalityId, municipalityName,
 *        vehicleType, durationHours, amountPaid, officialRate,
 *        isOvercharged: true, overchargeAmount }
 */
export default function ParkingRateChecker({ defaultMunicipalityId = 'kolkata', onReport }) {
  const [municipalityId, setMunicipalityId] = useState(defaultMunicipalityId);
  const [vehicleType, setVehicleType] = useState('2-wheeler');
  const [hours, setHours] = useState('1');
  const [amount, setAmount] = useState('');

  const municipality = getMunicipality(municipalityId);

  const result = useMemo(() => {
    const h = parseFloat(hours);
    const paid = parseFloat(amount);
    const official = getOfficialRate(municipalityId, vehicleType, h);
    if (official == null || amount === '' || Number.isNaN(paid) || paid < 0) return null;
    return {
      hours: h,
      paid,
      official,
      difference: paid - official,
      overcharged: paid > official,
    };
  }, [municipalityId, vehicleType, hours, amount]);

  const handleReport = () => {
    if (!result?.overcharged || !onReport) return;
    onReport({
      category: 'parking_overcharge',
      municipalityId,
      municipalityName: municipality?.name ?? '',
      vehicleType,
      durationHours: result.hours,
      amountPaid: result.paid,
      officialRate: result.official,
      isOvercharged: true,
      overchargeAmount: result.difference,
    });
  };

  return (
    <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 flex items-center justify-center">
          <IndianRupee className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
            Parking Rate Checker
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Check whether the attendant charged more than the official rate.
          </p>
        </div>
      </div>

      {/* Municipality */}
      <div>
        <span className={labelClass}>Municipality</span>
        <div role="radiogroup" aria-label="Municipality" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MUNICIPALITIES.map((m) => {
            const active = municipalityId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMunicipalityId(m.id)}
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

      {/* Vehicle type */}
      <div>
        <span className={labelClass}>Vehicle Type</span>
        <div role="radiogroup" aria-label="Vehicle type" className="grid grid-cols-2 gap-2">
          {VEHICLE_TYPES.map((v) => {
            const active = vehicleType === v.id;
            const Icon = v.id === '2-wheeler' ? Bike : Car;
            return (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setVehicleType(v.id)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                {v.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Duration + amount */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="parking-hours" className={labelClass}>
            Duration (hours)
          </label>
          <input
            id="parking-hours"
            type="number"
            inputMode="decimal"
            min="0.5"
            max="24"
            step="0.5"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="parking-amount" className={labelClass}>
            Amount Charged (₹)
          </label>
          <input
            id="parking-amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 50"
            className={inputClass}
          />
        </div>
      </div>

      {/* Result */}
      <div aria-live="polite">
        {result?.overcharged && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 space-y-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0" />
              <div className="space-y-1">
                <p className="font-display text-base font-extrabold text-red-700 dark:text-red-300">
                  Overcharge Violation Detected
                </p>
                <p className="text-sm text-red-800 dark:text-red-200">
                  You paid <strong>₹{result.paid}</strong>, but the official rate for{' '}
                  {result.hours} hr is <strong>₹{result.official}</strong>. You were overcharged by{' '}
                  <strong>₹{result.difference}</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReport}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
              Report This Overcharge
            </button>
          </div>
        )}

        {result && !result.overcharged && (
          <div
            role="status"
            className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3"
          >
            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-sm text-emerald-900 dark:text-emerald-200">
              <strong>Within the official rate.</strong> You paid ₹{result.paid}; the official rate
              for {result.hours} hr is ₹{result.official}.
            </p>
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Rate used: {describeSlab(municipalityId, vehicleType)}.{' '}
        <strong>Demo rates, not official.</strong> Always check the rate board at the parking lot.
      </p>
    </div>
  );
}
