import type { Patch, RemainingIncomeTimes } from "./Patch";
import { PatchSVG } from "./PatchSVG";
import { PATCH_METRICS, type SortType } from "./patchMetrics";

interface PatchListProps {
  patches: readonly Patch[];
  remainingIncomeTimes: RemainingIncomeTimes;
  placePatch: (patch: Patch) => void;
  sortType: SortType;
}

export function PatchList({
  remainingIncomeTimes,
  patches,
  placePatch,
  sortType,
}: PatchListProps) {
  return (
    <ul className="patch-list">
      {patches.map((patch) => (
        <PatchContainer
          key={patch.name}
          patch={patch}
          remainingIncomeTimes={remainingIncomeTimes}
          placePatch={placePatch}
          sortType={sortType}
        />
      ))}
    </ul>
  );
}

interface PatchContainerProps {
  patch: Patch;
  remainingIncomeTimes: RemainingIncomeTimes;
  placePatch: (patch: Patch) => void;
  sortType: SortType;
}

function PatchContainer({
  patch,
  remainingIncomeTimes,
  placePatch,
  sortType,
}: PatchContainerProps) {
  return (
    <li className="patch-card">
      <div className="patch-header">
        <span className="patch-name">{patch.name}</span>
        <button
          type="button"
          className="place-button"
          onClick={() => placePatch(patch)}
          aria-label={`Mark ${patch.name} as placed`}
          title="Mark as placed"
        >
          ✓
        </button>
      </div>
      <div className="patch-shape">
        <PatchSVG patch={patch} />
      </div>
      <div className="patch-cost">
        <span title="Button cost">
          <span aria-hidden="true">🔵</span>
          <span className="sr-only">Button cost</span> {patch.buttonCost}
        </span>
        <span title="Time cost">
          <span aria-hidden="true">⌛</span>
          <span className="sr-only">Time cost</span> {patch.timeCost}
        </span>
      </div>
      <dl className="patch-stats">
        {Object.entries(PATCH_METRICS).map(([key, metric]) => {
          const value = metric.value(patch, remainingIncomeTimes);
          return (
            <StatRow
              key={key}
              label={metric.label}
              value={metric.rounded ? floor(value) : value}
              highlighted={key === sortType}
            />
          );
        })}
      </dl>
    </li>
  );
}

interface StatRowProps {
  label: string;
  value: number;
  highlighted?: boolean;
}

function StatRow({ label, value, highlighted }: StatRowProps) {
  const className = [
    "patch-stat",
    highlighted && "is-highlighted",
    value < 0 && "is-negative",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function floor(n: number): number {
  return Math.floor(n * 100) / 100;
}
