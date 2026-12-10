type PatchRow = readonly [boolean, boolean, boolean, boolean, boolean];

/** パッチの形。3 行 × 5 列のマスで、true がパッチのあるマス。 */
export type PatchShape = readonly [PatchRow, PatchRow, PatchRow];

/** パッチ 1 枚の定義。数値の取り違えを防ぐため、名前付きで渡す。 */
export interface PatchSpec {
  readonly shape: PatchShape;
  readonly buttonCost: number;
  readonly timeCost: number;
  /** パッチに描かれたボタンの数（収入のたびに得られるボタン数）。 */
  readonly buttons: number;
}

export class Patch {
  readonly shape: PatchShape;
  readonly buttonCost: number;
  readonly timeCost: number;
  readonly buttons: number;

  readonly size: number;
  readonly name: string;

  constructor({ shape, buttonCost, timeCost, buttons }: PatchSpec) {
    this.shape = shape;
    this.buttonCost = buttonCost;
    this.timeCost = timeCost;
    this.buttons = buttons;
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

// 全パッチのカタログ。空でないことを型で保証する（z スコアの母集団になるため）。
export const Patches: readonly [Patch, ...Patch[]] = [
  new Patch({
    shape: [
      [true, false, false, false, false],
      [true, true, true, true, false],
      [false, false, false, true, false],
    ],
    buttonCost: 1,
    timeCost: 2,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [false, true, false, false, false],
      [true, true, true, true, false],
      [false, false, true, false, false],
    ],
    buttonCost: 2,
    timeCost: 1,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [true, true, true, true, true],
      [false, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 7,
    timeCost: 1,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [true, false, false, false, false],
      [true, true, true, true, false],
      [true, false, false, false, false],
    ],
    buttonCost: 7,
    timeCost: 2,
    buttons: 2,
  }),
  new Patch({
    shape: [
      [false, true, true, false, false],
      [true, true, true, true, false],
      [false, true, true, false, false],
    ],
    buttonCost: 5,
    timeCost: 3,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [false, true, false, false, false],
      [true, true, true, true, false],
      [false, true, false, false, false],
    ],
    buttonCost: 0,
    timeCost: 3,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [true, true, false, false, false],
      [false, true, true, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 3,
    timeCost: 2,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [false, false, true, false, false],
      [true, true, true, true, true],
      [false, false, true, false, false],
    ],
    buttonCost: 1,
    timeCost: 4,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [true, false, true, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 1,
    timeCost: 2,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 4,
    timeCost: 2,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [false, false, true, true, false],
      [false, false, false, false, false],
    ],
    buttonCost: 2,
    timeCost: 3,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [false, true, false, false, false],
      [true, true, true, false, false],
    ],
    buttonCost: 2,
    timeCost: 3,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [true, true, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 2,
    timeCost: 2,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [false, true, true, true, false],
      [false, false, false, false, false],
    ],
    buttonCost: 4,
    timeCost: 2,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [false, true, false, false, false],
      [true, true, true, false, false],
      [false, true, false, false, false],
    ],
    buttonCost: 5,
    timeCost: 4,
    buttons: 2,
  }),
  new Patch({
    shape: [
      [true, true, true, true, false],
      [false, true, true, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 7,
    timeCost: 4,
    buttons: 2,
  }),
  new Patch({
    shape: [
      [true, true, false, false, false],
      [false, true, true, false, false],
      [false, false, true, false, false],
    ],
    buttonCost: 10,
    timeCost: 4,
    buttons: 3,
  }),
  new Patch({
    shape: [
      [true, true, true, true, false],
      [true, true, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 10,
    timeCost: 5,
    buttons: 3,
  }),
  new Patch({
    shape: [
      [true, true, true, true, false],
      [false, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 3,
    timeCost: 3,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [true, true, true, true, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 10,
    timeCost: 3,
    buttons: 2,
  }),
  new Patch({
    shape: [
      [true, true, true, true, false],
      [true, false, false, true, false],
      [false, false, false, false, false],
    ],
    buttonCost: 1,
    timeCost: 5,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [true, false, true, false, false],
      [true, true, true, false, false],
      [false, true, false, false, false],
    ],
    buttonCost: 3,
    timeCost: 6,
    buttons: 2,
  }),
  new Patch({
    shape: [
      [true, true, false, false, false],
      [true, true, true, false, false],
      [false, false, true, false, false],
    ],
    buttonCost: 8,
    timeCost: 6,
    buttons: 3,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [false, true, false, false, false],
      [false, true, false, false, false],
    ],
    buttonCost: 5,
    timeCost: 5,
    buttons: 2,
  }),
  new Patch({
    shape: [
      [true, true, true, true, false],
      [false, true, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 3,
    timeCost: 4,
    buttons: 1,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [false, true, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 2,
    timeCost: 2,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [true, true, false, false, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 3,
    timeCost: 1,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [true, true, false, false, false],
      [false, true, true, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 7,
    timeCost: 6,
    buttons: 3,
  }),
  new Patch({
    shape: [
      [true, true, false, false, false],
      [true, true, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 6,
    timeCost: 5,
    buttons: 2,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 4,
    timeCost: 6,
    buttons: 2,
  }),
  new Patch({
    shape: [
      [true, true, true, false, false],
      [false, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 2,
    timeCost: 2,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [true, true, false, false, false],
      [false, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 2,
    timeCost: 1,
    buttons: 0,
  }),
  new Patch({
    shape: [
      [true, true, false, false, false],
      [true, false, false, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 1,
    timeCost: 3,
    buttons: 0,
  }),
];
