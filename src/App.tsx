import { useState } from "react";
import {
  type Patch,
  Patches,
  type RemainingIncomeTimes,
  type SortType,
  sortPatchesByEvaluation,
  sortPatchesByProfit,
} from "./Patch";
import { PatchList } from "./PatchList";
import { PlacedPatchList } from "./PlacedPatchList";
import { RemainingIncomeTimesButtons } from "./RemainingIncomeTimesButtons";
import { SortTypeButtons } from "./SortTypeButtons";

import "./App.css";

function App() {
  const defaultRemainingIncomeTimes: RemainingIncomeTimes = 9;
  const defaultPatches = sortPatchesByEvaluation(
    defaultRemainingIncomeTimes,
    Patches,
    Patches,
  );
  const [remainingIncomeTimes, setRemainingIncomeTimes] =
    useState<RemainingIncomeTimes>(defaultRemainingIncomeTimes);
  const [patches, setPatches] = useState(defaultPatches);
  const [placedPatches, setPlacedPatches] = useState<Patch[]>([]);
  const [sortType, setSortType] = useState<SortType>("evaluation");

  const resortPatches = (
    remainingIncomeTimes: RemainingIncomeTimes,
    sortType: SortType,
  ) => {
    switch (sortType) {
      case "evaluation":
        setPatches(
          sortPatchesByEvaluation(remainingIncomeTimes, patches, Patches),
        );
        break;
      case "profit":
        setPatches(sortPatchesByProfit(remainingIncomeTimes, patches));
        break;
    }
  };

  const placePatch = (patch: Patch) => {
    setPatches(patches.filter((p) => p.name !== patch.name));
    setPlacedPatches([...placedPatches, patch]);
  };
  const restorePlacedPatch = (patch: Patch) => {
    setPlacedPatches(placedPatches.filter((p) => p.name !== patch.name));
    setPatches([...patches, patch]);
  };

  return (
    <div className="App">
      <h1 className="App-title">Patchwork Calculator</h1>
      <div className="App-controls">
        <div className="App-control">
          <span id="income-label" className="App-control-label">
            Incomes left
          </span>
          <RemainingIncomeTimesButtons
            remainingIncomeTimes={remainingIncomeTimes}
            setRemainingIncomeTimes={setRemainingIncomeTimes}
            resortPatches={(remainingIncomeTimes) =>
              resortPatches(remainingIncomeTimes, sortType)
            }
          />
        </div>
        <div className="App-control">
          <span id="sort-label" className="App-control-label">
            Sort by
          </span>
          <SortTypeButtons
            sortType={sortType}
            resortPatches={(sortType) =>
              resortPatches(remainingIncomeTimes, sortType)
            }
            setSortType={setSortType}
          />
        </div>
      </div>

      <h2 className="App-section-title">Available Patches</h2>
      <PatchList
        patches={patches}
        remainingIncomeTimes={remainingIncomeTimes}
        placePatch={placePatch}
        sortType={sortType}
      />

      {placedPatches.length > 0 && (
        <h2 className="App-section-title App-section-title-spaced">
          Placed Patches
        </h2>
      )}
      <PlacedPatchList
        placedPatches={placedPatches}
        restorePlacedPatch={restorePlacedPatch}
      />

      <details className="App-formula">
        <summary>How are these values calculated?</summary>
        <p>
          <code>
            Profit = [patch size] * 2 + [buttons on patch] * [remaining income
            times] - [button cost]
          </code>
        </p>
        <p>
          <code>
            Buttons/Cost = [buttons on patch] / ([button cost] + [time cost])
          </code>
        </p>
        <p>
          <code>Profit/Time = [Profit] / [time cost]</code>
        </p>
        <p>
          For more details, see{" "}
          <a
            href="https://bodoge.hoobby.net/games/patchwork/strategies/44084"
            target="_blank"
            rel="noreferrer"
          >
            強いパッチはどれか？
          </a>{" "}
          (written in Japanese).
        </p>
      </details>
      <footer className="App-footer">
        <a
          href="https://github.com/kumackey/patchwork-calculator"
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
        {" · "}
        <a
          href="https://twitter.com/kumackey_"
          target="_blank"
          rel="noreferrer"
        >
          @kumackey_
        </a>
      </footer>
    </div>
  );
}

export default App;
