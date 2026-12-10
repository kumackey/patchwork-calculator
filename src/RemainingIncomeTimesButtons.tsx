import type { RemainingIncomeTimes } from "./Patch";

interface RemainingIncomeTimesButtonsProps {
  remainingIncomeTimes: RemainingIncomeTimes;
  resortPatches: (remainingIncomeTimes: RemainingIncomeTimes) => void;
  setRemainingIncomeTimes: (remainingIncomeTimes: RemainingIncomeTimes) => void;
}

const options: RemainingIncomeTimes[] = [9, 8, 7, 6, 5, 4, 3, 2, 1];

export function RemainingIncomeTimesButtons({
  remainingIncomeTimes,
  resortPatches,
  setRemainingIncomeTimes,
}: RemainingIncomeTimesButtonsProps) {
  return (
    <fieldset
      className="segmented segmented-fill"
      aria-labelledby="income-label"
    >
      {options.map((i) => (
        <button
          type="button"
          key={i}
          aria-pressed={remainingIncomeTimes === i}
          onClick={() => {
            setRemainingIncomeTimes(i);
            resortPatches(i);
          }}
        >
          {i}
        </button>
      ))}
    </fieldset>
  );
}
