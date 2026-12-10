import { SORT_TYPES, type SortType } from "./patchMetrics";

interface SortTypeButtonsProps {
  value: SortType;
  onChange: (value: SortType) => void;
}

export function SortTypeButtons({ value, onChange }: SortTypeButtonsProps) {
  return (
    <fieldset className="segmented" aria-labelledby="sort-label">
      {SORT_TYPES.map(({ type, label }) => (
        <button
          type="button"
          key={type}
          aria-pressed={value === type}
          onClick={() => onChange(type)}
        >
          {label}
        </button>
      ))}
    </fieldset>
  );
}
