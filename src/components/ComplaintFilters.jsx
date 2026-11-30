import { Filter, X } from 'lucide-react';
import { CITIES } from '../data/seedData';
import { MUNICIPALITIES, getMunicipalityByCityId } from '../data/wardsData';

const selectClass =
  'w-full text-xs font-medium bg-white/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30';

/**
 * Real-time filters: Municipality, Ward Number, Issue Category.
 *  - city / onCityChange: the app's selected city id ('all', 'Kolkata', ...)
 *  - wardNo / onWardNoChange: ward number as a string ('' = any)
 *  - category / onCategoryChange: category id ('all' = any)
 *  - showMunicipality: set false where city chips already exist
 */
export default function ComplaintFilters({
  city,
  onCityChange,
  showMunicipality = true,
  wardNo,
  onWardNoChange,
  category,
  onCategoryChange,
  categories,
}) {
  const municipality = getMunicipalityByCityId(city);
  const maxWard = municipality
    ? municipality.wardCount
    : Math.max(...MUNICIPALITIES.map((m) => m.wardCount));

  const isFiltered = wardNo !== '' || category !== 'all';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
        <Filter className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
        Filter
      </span>

      {showMunicipality && (
        <div className="w-full sm:w-44">
          <select
            aria-label="Municipality"
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            className={selectClass}
          >
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="w-28">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={maxWard}
          aria-label="Ward number"
          value={wardNo}
          onChange={(e) => onWardNoChange(e.target.value)}
          placeholder="Ward no."
          className={selectClass}
        />
      </div>

      <div className="w-full sm:w-44">
        <select
          aria-label="Issue category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className={selectClass}
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {isFiltered && (
        <button
          type="button"
          onClick={() => {
            onWardNoChange('');
            onCategoryChange('all');
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-3 h-3" />
          Clear
        </button>
      )}
    </div>
  );
}
