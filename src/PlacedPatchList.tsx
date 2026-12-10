import type { Patch } from "./Patch";
import { PatchSVG } from "./PatchSVG";

interface PatchListProps {
  placedPatches: readonly Patch[];
  restorePlacedPatch: (patch: Patch) => void;
}

export function PlacedPatchList({
  placedPatches,
  restorePlacedPatch,
}: PatchListProps) {
  return (
    <ul className="placed-list">
      {placedPatches.map((patch: Patch) => (
        <li key={patch.name}>
          <button
            type="button"
            className="placed-item"
            onClick={() => restorePlacedPatch(patch)}
            aria-label={`Restore ${patch.name}`}
            title={`${patch.name} — click to restore`}
          >
            <PatchSVG patch={patch} />
          </button>
        </li>
      ))}
    </ul>
  );
}
