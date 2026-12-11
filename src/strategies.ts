import {
  applyMove,
  createGame,
  currentPlayer,
  type GameState,
  isGameOver,
  legalMoves,
  type Move,
  type PlayerId,
  type Rng,
  remainingIncomes,
  score,
  winner,
} from "./game";
import {
  type Patch,
  Patches,
  REMAINING_INCOME_TIMES,
  type RemainingIncomeTimes,
} from "./Patch";

/** 局面から次の手を選ぶ CPU。 */
export type Strategy = (state: GameState, rng: Rng) => Move;

function toRemainingIncomeTimes(n: number): RemainingIncomeTimes {
  return REMAINING_INCOME_TIMES.find((t) => t === n) ?? 1;
}

/** 買えるパッチのうち `value` が最大のものを買う。買えなければ前進。 */
function greedy(
  value: (patch: Patch, remaining: RemainingIncomeTimes) => number,
): Strategy {
  return (state) => {
    const position = state.players[currentPlayer(state)].position;
    const remaining = toRemainingIncomeTimes(remainingIncomes(position));
    let best: Move = { type: "advance" };
    let bestValue = Number.NEGATIVE_INFINITY;
    for (const move of legalMoves(state)) {
      if (move.type !== "buy") continue;
      const v = value(move.patch, remaining);
      if (v > bestValue) {
        best = move;
        bestValue = v;
      }
    }
    return best;
  };
}

export const STRATEGIES = {
  evaluation: {
    label: "CPU (Evaluation)",
    choose: greedy((patch, remaining) => patch.evaluation(remaining, Patches)),
  },
  profit: {
    label: "CPU (Profit)",
    choose: greedy((patch, remaining) => patch.profit(remaining)),
  },
  random: {
    label: "CPU (Random)",
    choose: (state, rng) => {
      const moves = legalMoves(state);
      return moves[Math.floor(rng() * moves.length)] ?? { type: "advance" };
    },
  },
} satisfies Record<string, { label: string; choose: Strategy }>;

export type StrategyKey = keyof typeof STRATEGIES;

export function isStrategyKey(key: string): key is StrategyKey {
  return Object.keys(STRATEGIES).includes(key);
}

/** 両者とも CPU でゲームを最後まで進める。 */
export function playOut(
  state: GameState,
  strategies: readonly [Strategy, Strategy],
  rng: Rng,
): GameState {
  let s = state;
  while (!isGameOver(s)) {
    s = applyMove(s, strategies[currentPlayer(s)](s, rng));
  }
  return s;
}

export interface MatchResult {
  readonly games: number;
  readonly wins: readonly [number, number];
  readonly averageScores: readonly [number, number];
}

/**
 * `games` 回対戦させた集計。先手の有利不利を打ち消すため、先手を交互に入れ替える。
 */
export function runMatch(
  strategies: readonly [Strategy, Strategy],
  games: number,
  rng: Rng,
): MatchResult {
  const wins: [number, number] = [0, 0];
  const totals: [number, number] = [0, 0];
  for (let i = 0; i < games; i++) {
    const startingPlayer: PlayerId = i % 2 === 0 ? 0 : 1;
    const end = playOut(createGame(rng, startingPlayer), strategies, rng);
    const w = winner(end);
    if (w !== null) wins[w]++;
    totals[0] += score(end, 0).total;
    totals[1] += score(end, 1).total;
  }
  return {
    games,
    wins,
    averageScores: [totals[0] / games, totals[1] / games],
  };
}
