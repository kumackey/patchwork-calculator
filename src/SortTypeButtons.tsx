import type { SortType } from "./Patch";

interface SortTypeButtonsProps {
  sortType: SortType;
  setSortType: (sortType: SortType) => void;
  resortPatches: (sortType: SortType) => void;
}

const sortButtons: { type: SortType; label: string }[] = [
  { type: "evaluation", label: "Evaluation" },
  { type: "profit", label: "Profit" },
];

export function SortTypeButtons({
  resortPatches,
  sortType,
  setSortType,
}: SortTypeButtonsProps) {
  return (
    <fieldset className="segmented" aria-labelledby="sort-label">
      {sortButtons.map(({ type, label }) => (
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
