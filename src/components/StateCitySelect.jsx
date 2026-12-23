import { useMemo, useState } from 'react';
import { INDIA_STATES, getCitiesForState } from '../utils/indiaLocations';

/**
 * Cascading Indian State & City dropdown selector with an "Other" custom-city input fallback.
 */
export default function StateCitySelect({
  stateValue = '',
  cityValue = '',
  onChange,
  showLabels = true,
  className = '',
  fieldClassName = 'w-full rounded-xl bg-white border border-black/15 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none',
}) {
  const cities = useMemo(() => getCitiesForState(stateValue), [stateValue]);
  const [customMode, setCustomMode] = useState(false);

  const isKnownCity =
    !cityValue || cities.some((c) => c.toLowerCase() === String(cityValue).trim().toLowerCase());
  const useCustomCity = customMode || (Boolean(stateValue) && Boolean(cityValue) && !isKnownCity);

  const handleStateChange = (e) => {
    const nextState = e.target.value;
    setCustomMode(false);
    const nextCities = getCitiesForState(nextState);
    const keepCity = nextCities.some(
      (c) => c.toLowerCase() === String(cityValue).trim().toLowerCase()
    );
    onChange({
      state: nextState,
      city: keepCity ? cityValue : '',
    });
  };

  const handleCitySelect = (e) => {
    const val = e.target.value;
    if (val === '__other__') {
      setCustomMode(true);
      onChange({ state: stateValue, city: '' });
      return;
    }
    setCustomMode(false);
    onChange({ state: stateValue, city: val });
  };

  return (
    <div className={className}>
      <div>
        {showLabels && <label className="block uppercase font-semibold mb-1">State *</label>}
        <select
          required
          value={stateValue}
          onChange={handleStateChange}
          aria-label="State"
          className={fieldClassName}
        >
          <option value="">Select State *</option>
          {INDIA_STATES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div>
        {showLabels && <label className="block uppercase font-semibold mb-1">City *</label>}
        {useCustomCity ? (
          <div className="space-y-1">
            <input
              required
              placeholder="Enter City / Town *"
              value={cityValue}
              onChange={(e) => onChange({ state: stateValue, city: e.target.value })}
              aria-label="Custom City"
              className={fieldClassName}
            />
            {cities.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCustomMode(false);
                  onChange({ state: stateValue, city: '' });
                }}
                className="text-[10px] font-medium text-[#71717A] hover:text-[#0E0E0E] cursor-pointer"
              >
                Choose from city list
              </button>
            )}
          </div>
        ) : (
          <select
            required
            disabled={!stateValue}
            value={cityValue}
            onChange={handleCitySelect}
            aria-label="City"
            className={`${fieldClassName} disabled:opacity-55 disabled:cursor-not-allowed`}
          >
            <option value="">{stateValue ? 'Select City *' : 'Select State first'}</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            {stateValue && <option value="__other__">Other (Enter manually)</option>}
          </select>
        )}
      </div>
    </div>
  );
}
