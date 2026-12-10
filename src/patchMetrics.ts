import { type Patch, Patches, type RemainingIncomeTimes } from "./Patch";

interface PatchMetric {
  label: string;
  value: (patch: Patch, remainingIncomeTimes: RemainingIncomeTimes) => number;
  rounded: boolean;
}

// パッチカードに表示する指標。並び順がそのまま表示順になる。
export const PATCH_METRICS = {
  profit: {
    label: "Profit",
    value: (patch, remainingIncomeTimes) => patch.profit(remainingIncomeTimes),
    rounded: false,
  },
  buttonsPerCost: {
    label: "Btn/Cost",
    value: (patch) => patch.buttonsPerCost(),
    rounded: true,
  },
  profitPerTime: {
    label: "Profit/t",
    value: (patch, remainingIncomeTimes) =>
      patch.profitPerTime(remainingIncomeTimes),
    rounded: true,
  },
  evaluation: {
    label: "Eval",
    // z スコアの母集団は全パッチのカタログ
    value: (patch, remainingIncomeTimes) =>
      patch.evaluation(remainingIncomeTimes, Patches),
    rounded: true,
  },
} satisfies Record<string, PatchMetric>;

export type MetricKey = keyof typeof PATCH_METRICS;

// ソート種別。指標キーを1行追加すれば、その指標の降順ソートとボタンが増える。
export const SORT_TYPES = [
  { type: "evaluation", label: "Evaluation" },
  { type: "profit", label: "Profit" },
] as const satisfies readonly { type: MetricKey; label: string }[];

export type SortType = (typeof SORT_TYPES)[number]["type"];

export function sortPatches(
  sortType: SortType,
  remainingIncomeTimes: RemainingIncomeTimes,
  patches: readonly Patch[],
): Patch[] {
  const { value } = PATCH_METRICS[sortType];
  return [...patches].sort(
    (a, b) => value(b, remainingIncomeTimes) - value(a, remainingIncomeTimes),
  );
}
