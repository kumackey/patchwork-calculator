import { REMAINING_INCOME_TIMES, type RemainingIncomeTimes } from "./Patch";

interface RemainingIncomeTimesButtonsProps {
  remainingIncomeTimes: RemainingIncomeTimes;
  resortPatches: (remainingIncomeTimes: RemainingIncomeTimes) => void;
  setRemainingIncomeTimes: (remainingIncomeTimes: RemainingIncomeTimes) => void;
}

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
      {REMAINING_INCOME_TIMES.map((i) => (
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
