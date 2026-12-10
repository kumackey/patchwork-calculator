import {
  type Patch,
  Patches,
  REMAINING_INCOME_TIMES,
  type RemainingIncomeTimes,
} from "./Patch";
import { sortPatches } from "./patchMetrics";

const buttonCostWeightings: Record<RemainingIncomeTimes, number> = {
  1: 0,
  2: 0.0625,
  3: 0.125,
  4: 0.25,
  5: 0.5,
  6: 0.75,
  7: 0.875,
  8: 0.9375,
  9: 0.96875,
};

// 評価値の定義（母集団に対する z スコアの加重和）をテスト側で独立に書いたもの。
function referenceEvaluation(
  patch: Patch,
  remainingIncomeTimes: RemainingIncomeTimes,
  population: readonly Patch[],
): number {
  const zScore = (value: (p: Patch) => number) => {
    const values = population.map(value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance =
      values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
    return (value(patch) - mean) / Math.sqrt(variance);
  };
  const w = buttonCostWeightings[remainingIncomeTimes];
  return (
    zScore((p) => p.buttonsPerCost()) * w +
    zScore((p) => p.profitPerTime(remainingIncomeTimes)) * (1 - w)
  );
}

// 母集団を Patches の暗黙参照から引数に変えたときの、変更前の並び順（Patches のインデックス）。
const expectedOrderByRemainingIncomeTimes: Record<
  RemainingIncomeTimes,
  number[]
> = {
  1: [
    1, 0, 8, 5, 2, 4, 11, 12, 13, 3, 7, 6, 10, 25, 26, 9, 20, 18, 24, 30, 31,
    21, 14, 15, 32, 23, 22, 17, 29, 28, 16, 19, 27,
  ],
  2: [
    1, 0, 2, 5, 3, 8, 4, 11, 12, 13, 7, 6, 10, 9, 25, 26, 20, 18, 14, 15, 21,
    24, 23, 30, 31, 22, 17, 16, 32, 29, 19, 27, 28,
  ],
  3: [
    1, 2, 3, 5, 0, 4, 8, 6, 7, 10, 11, 12, 13, 9, 14, 20, 15, 18, 21, 25, 26,
    24, 16, 22, 17, 23, 19, 27, 29, 28, 30, 31, 32,
  ],
  4: [
    1, 3, 2, 5, 4, 6, 0, 7, 10, 9, 14, 8, 15, 16, 21, 11, 12, 13, 18, 20, 17,
    22, 23, 24, 19, 27, 29, 28, 25, 26, 30, 31, 32,
  ],
  5: [
    5, 3, 2, 1, 6, 7, 10, 14, 16, 4, 9, 21, 15, 22, 17, 27, 23, 18, 20, 19, 29,
    28, 24, 0, 8, 11, 12, 13, 25, 26, 30, 31, 32,
  ],
  6: [
    5, 3, 14, 6, 16, 27, 2, 21, 7, 10, 22, 17, 23, 15, 9, 29, 18, 28, 20, 4, 19,
    24, 1, 0, 8, 11, 12, 13, 25, 26, 30, 31, 32,
  ],
  7: [
    5, 3, 27, 14, 16, 21, 22, 6, 7, 10, 17, 23, 29, 15, 9, 28, 2, 18, 20, 19,
    24, 4, 1, 0, 8, 11, 12, 13, 25, 26, 30, 31, 32,
  ],
  8: [
    5, 3, 27, 14, 21, 16, 22, 6, 10, 7, 17, 23, 29, 15, 28, 9, 18, 20, 19, 2,
    24, 4, 1, 0, 8, 11, 12, 13, 25, 26, 30, 31, 32,
  ],
  9: [
    5, 3, 27, 14, 21, 16, 22, 6, 17, 10, 7, 23, 29, 15, 28, 9, 18, 20, 19, 24,
    2, 4, 1, 0, 8, 11, 12, 13, 25, 26, 30, 31, 32,
  ],
};

describe.each(REMAINING_INCOME_TIMES)("remainingIncomeTimes=%i", (r) => {
  test("評価値は母集団 Patches に対する z スコアの加重和", () => {
    for (const patch of Patches) {
      expect(patch.evaluation(r, Patches)).toBeCloseTo(
        referenceEvaluation(patch, r, Patches),
        12,
      );
    }
  });

  test("評価値順の並びが変わらない", () => {
    const sorted = sortPatches("evaluation", r, Patches);
    expect(sorted.map((p) => Patches.indexOf(p))).toEqual(
      expectedOrderByRemainingIncomeTimes[r],
    );
  });

  test("一部を配置済みにしても、残りの評価値は全カタログを母集団として計算される", () => {
    const remaining = Patches.slice(5);
    const sorted = sortPatches("evaluation", r, remaining);
    expect(sorted.map((p) => Patches.indexOf(p))).toEqual(
      expectedOrderByRemainingIncomeTimes[r].filter((i) => i >= 5),
    );
  });
});

test("評価値は引数で渡した母集団に依存する", () => {
  const patch = Patches[0];
  const population = Patches.slice(0, 10);
  expect(patch.evaluation(5, population)).toBeCloseTo(
    referenceEvaluation(patch, 5, population),
    12,
  );
  expect(patch.evaluation(5, population)).not.toBeCloseTo(
    patch.evaluation(5, Patches),
    6,
  );
});

test("残り収入回数は 9→1 の順", () => {
  expect(REMAINING_INCOME_TIMES).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
});
