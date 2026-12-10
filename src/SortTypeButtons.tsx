import { SORT_TYPES, type SortType } from "./patchMetrics";

interface SortTypeButtonsProps {
  sortType: SortType;
  setSortType: (sortType: SortType) => void;
  resortPatches: (sortType: SortType) => void;
}

export function SortTypeButtons({
  resortPatches,
  sortType,
  setSortType,
}: SortTypeButtonsProps) {
  return (
    <fieldset className="segmented" aria-labelledby="sort-label">
      {SORT_TYPES.map(({ type, label }) => (
        <button
          type="button"
          key={type}
          aria-pressed={sortType === type}
          onClick={() => {
            setSortType(type);
            resortPatches(type);
          }}
        >
          {label}
        </button>
      ))}
    </fieldset>
  );
}
