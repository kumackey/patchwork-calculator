export class Patch {
  shape: PatchShape;
  buttonCost: number;
  timeCost: number;
  buttons: number;

  size: number;
  name: string;

  constructor(
    shape: PatchShape,
    buttonCost: number,
    timeCost: number,
    buttonsEarned: number,
  ) {
    this.shape = shape;
    this.buttonCost = buttonCost;
    this.timeCost = timeCost;
    this.buttons = buttonsEarned;
    this.size = this.calculateSize();
    this.name = this.generateName();
  }

  private calculateSize(): number {
    return this.shape.reduce(
      (sum, row) => sum + row.filter((cell) => cell).length,
      0,
    );
  }

  private generateName(): string {
    return `${this.buttonCost}-${this.timeCost}(${this.size})+${this.buttons}`;
  }

  profit(remainingIncomeTimes: RemainingIncomeTimes): number {
    return (
      this.buttons * remainingIncomeTimes + 2 * this.size - this.buttonCost
    );
  }

  buttonsPerCost(): number {
    return this.buttons / (this.buttonCost + this.timeCost);
  }

  profitPerTime(remainingIncomeTimes: RemainingIncomeTimes): number {
    return this.profit(remainingIncomeTimes) / this.timeCost;
  }

  /**
   * z スコアの母集団 `population`（通常は全パッチのカタログ `Patches`）と
   * 比べた評価値。
   */
  evaluation(
    remainingIncomeTimes: RemainingIncomeTimes,
    population: readonly Patch[],
  ): number {
    const stats = populationStats(population, remainingIncomeTimes);
    const buttonCostWeighting = buttonCostWeightings[remainingIncomeTimes];
    return (
      zScore(this.buttonsPerCost(), stats.buttonsPerCost) *
        buttonCostWeighting +
      zScore(this.profitPerTime(remainingIncomeTimes), stats.profitPerTime) *
        (1 - buttonCostWeighting)
    );
  }
}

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

type PatchShape = [
  [boolean, boolean, boolean, boolean, boolean],
  [boolean, boolean, boolean, boolean, boolean],
  [boolean, boolean, boolean, boolean, boolean],
];

// 残り収入回数の選択肢。並び順は UI のボタン表示順（9→1）。
export const REMAINING_INCOME_TIMES = [9, 8, 7, 6, 5, 4, 3, 2, 1] as const;

export type RemainingIncomeTimes = (typeof REMAINING_INCOME_TIMES)[number];

interface Stats {
  mean: number;
  stdDev: number;
}

interface PopulationStats {
  buttonsPerCost: Stats;
  profitPerTime: Stats;
}

// 平均・標準偏差は母集団と残り収入回数だけで決まるので、ソートの比較ごとに
// 再計算しないよう組ごとに一度だけ計算して覚えておく。
// 母集団の配列は渡したあとに変更しない前提（カタログ Patches も変更しない）。
const statsCache = new WeakMap<
  readonly Patch[],
  Map<RemainingIncomeTimes, PopulationStats>
>();

function populationStats(
  population: readonly Patch[],
  remainingIncomeTimes: RemainingIncomeTimes,
): PopulationStats {
  let byTimes = statsCache.get(population);
  if (byTimes === undefined) {
    byTimes = new Map();
    statsCache.set(population, byTimes);
  }
  let stats = byTimes.get(remainingIncomeTimes);
  if (stats === undefined) {
    stats = {
      buttonsPerCost: meanAndStdDev(population.map((p) => p.buttonsPerCost())),
      profitPerTime: meanAndStdDev(
        population.map((p) => p.profitPerTime(remainingIncomeTimes)),
      ),
    };
    byTimes.set(remainingIncomeTimes, stats);
  }
  return stats;
}

function meanAndStdDev(values: number[]): Stats {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return { mean, stdDev: Math.sqrt(variance) };
}

function zScore(value: number, { mean, stdDev }: Stats): number {
  return (value - mean) / stdDev;
}

export const Patches: Patch[] = [
  new Patch(
    [
      [true, false, false, false, false],
      [true, true, true, true, false],
      [false, false, false, true, false],
    ],
    1,
    2,
    0,
  ),
  new Patch(
    [
      [false, true, false, false, false],
      [true, true, true, true, false],
      [false, false, true, false, false],
    ],
    2,
    1,
    0,
  ),
  new Patch(
    [
      [true, true, true, true, true],
      [false, false, false, false, false],
      [false, false, false, false, false],
    ],
    7,
    1,
    1,
  ),
  new Patch(
    [
      [true, false, false, false, false],
      [true, true, true, true, false],
      [true, false, false, false, false],
    ],
    7,
    2,
    2,
  ),
  new Patch(
    [
      [false, true, true, false, false],
      [true, true, true, true, false],
      [false, true, true, false, false],
    ],
    5,
    3,
    1,
  ),
  new Patch(
    [
      [false, true, false, false, false],
      [true, true, true, true, false],
      [false, true, false, false, false],
    ],
    0,
    3,
    1,
  ),
  new Patch(
    [
      [true, true, false, false, false],
      [false, true, true, false, false],
      [false, false, false, false, false],
    ],
    3,
    2,
    1,
  ),
  new Patch(
    [
      [false, false, true, false, false],
      [true, true, true, true, true],
      [false, false, true, false, false],
    ],
    1,
    4,
    1,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [true, false, true, false, false],
      [false, false, false, false, false],
    ],
    1,
    2,
    0,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    4,
    2,
    1,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [false, false, true, true, false],
      [false, false, false, false, false],
    ],
    2,
    3,
    1,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [false, true, false, false, false],
      [true, true, true, false, false],
    ],
    2,
    3,
    0,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [true, true, false, false, false],
      [false, false, false, false, false],
    ],
    2,
    2,
    0,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [false, true, true, true, false],
      [false, false, false, false, false],
    ],
    4,
    2,
    0,
  ),
  new Patch(
    [
      [false, true, false, false, false],
      [true, true, true, false, false],
      [false, true, false, false, false],
    ],
    5,
    4,
    2,
  ),
  new Patch(
    [
      [true, true, true, true, false],
      [false, true, true, false, false],
      [false, false, false, false, false],
    ],
    7,
    4,
    2,
  ),
  new Patch(
    [
      [true, true, false, false, false],
      [false, true, true, false, false],
      [false, false, true, false, false],
    ],
    10,
    4,
    3,
  ),
  new Patch(
    [
      [true, true, true, true, false],
      [true, true, false, false, false],
      [false, false, false, false, false],
    ],
    10,
    5,
    3,
  ),
  new Patch(
    [
      [true, true, true, true, false],
      [false, false, false, false, false],
      [false, false, false, false, false],
    ],
    3,
    3,
    1,
  ),
  new Patch(
    [
      [true, true, true, true, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    10,
    3,
    2,
  ),
  new Patch(
    [
      [true, true, true, true, false],
      [true, false, false, true, false],
      [false, false, false, false, false],
    ],
    1,
    5,
    1,
  ),
  new Patch(
    [
      [true, false, true, false, false],
      [true, true, true, false, false],
      [false, true, false, false, false],
    ],
    3,
    6,
    2,
  ),
  new Patch(
    [
      [true, true, false, false, false],
      [true, true, true, false, false],
      [false, false, true, false, false],
    ],
    8,
    6,
    3,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [false, true, false, false, false],
      [false, true, false, false, false],
    ],
    5,
    5,
    2,
  ),
  new Patch(
    [
      [true, true, true, true, false],
      [false, true, false, false, false],
      [false, false, false, false, false],
    ],
    3,
    4,
    1,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [false, true, false, false, false],
      [false, false, false, false, false],
    ],
    2,
    2,
    0,
  ),
  new Patch(
    [
      [true, true, false, false, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    3,
    1,
    0,
  ),
  new Patch(
    [
      [true, true, false, false, false],
      [false, true, true, false, false],
      [false, false, false, false, false],
    ],
    7,
    6,
    3,
  ),
  new Patch(
    [
      [true, true, false, false, false],
      [true, true, false, false, false],
      [false, false, false, false, false],
    ],
    6,
    5,
    2,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    4,
    6,
    2,
  ),
  new Patch(
    [
      [true, true, true, false, false],
      [false, false, false, false, false],
      [false, false, false, false, false],
    ],
    2,
    2,
    0,
  ),
  new Patch(
    [
      [true, true, false, false, false],
      [false, false, false, false, false],
      [false, false, false, false, false],
    ],
    2,
    1,
    0,
  ),
  new Patch(
    [
      [true, true, false, false, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    1,
    3,
    0,
  ),
];
