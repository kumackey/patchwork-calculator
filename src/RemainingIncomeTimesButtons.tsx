import { REMAINING_INCOME_TIMES, type RemainingIncomeTimes } from "./Patch";

interface RemainingIncomeTimesButtonsProps {
  value: RemainingIncomeTimes;
  onChange: (value: RemainingIncomeTimes) => void;
}

export function RemainingIncomeTimesButtons({
  value,
  onChange,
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
          aria-pressed={value === i}
          onClick={() => onChange(i)}
        >
          {i}
        </button>
      ))}
    </fieldset>
  );
}
