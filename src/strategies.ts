import {
  applyMove,
  createGame,
  currentPlayer,
  type GameState,
  income,
  isGameOver,
  legalMoves,
  type Move,
  other,
  type PlayerId,
  type Rng,
  remainingIncomes,
  score,
  TIME_TRACK_END,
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

/**
 * 途中の局面での見込み得点。今の得点に、残りの収入（収入 × 残り収入回数）と
 * 残り時間（前進すれば 1 マス 1 ボタンになる）を足したもの。
 */
export function estimatedScore(state: GameState, player: PlayerId): number {
  const p = state.players[player];
  return (
    score(state, player).total +
    income(p) * remainingIncomes(p.position) +
    (TIME_TRACK_END - p.position)
  );
}

/** `player` から見た局面の値。終局なら確定した得点差（同点は先にゴールした方を少し上に）。 */
function evaluate(state: GameState, player: PlayerId): number {
  const opponent = other(player);
  if (isGameOver(state)) {
    const diff = score(state, player).total - score(state, opponent).total;
    return diff + (state.firstFinisher === player ? 0.5 : -0.5);
  }
  return estimatedScore(state, player) - estimatedScore(state, opponent);
}

/** α-β 法で枝が早く切れるよう、良さそうな手（Profit の大きい買い）から読む。 */
function orderedMoves(state: GameState): Move[] {
  const position = state.players[currentPlayer(state)].position;
  const remaining = toRemainingIncomeTimes(remainingIncomes(position));
  const value = (move: Move) =>
    move.type === "buy" ? move.patch.profit(remaining) : 0;
  return legalMoves(state).sort((a, b) => value(b) - value(a));
}

/**
 * `depth` 手先まで読む min-max 法（α-β 枝刈り）。手番は交互とは限らないので、
 * 局面ごとに手番が `player` なら最大化、相手なら最小化する。
 */
function alphaBeta(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  player: PlayerId,
): number {
  if (depth === 0 || isGameOver(state)) return evaluate(state, player);
  const maximizing = currentPlayer(state) === player;
  let a = alpha;
  let b = beta;
  for (const move of orderedMoves(state)) {
    const v = alphaBeta(applyMove(state, move), depth - 1, a, b, player);
    if (maximizing) a = Math.max(a, v);
    else b = Math.min(b, v);
    if (a >= b) break;
  }
  return maximizing ? a : b;
}

/** `depth` 手先まで読んで一番良い手を選ぶ CPU。 */
export function minimax(depth: number): Strategy {
  return (state) => {
    const me = currentPlayer(state);
    let best: Move = { type: "advance" };
    let bestValue = Number.NEGATIVE_INFINITY;
    for (const move of orderedMoves(state)) {
      const v = alphaBeta(
        applyMove(state, move),
        depth - 1,
        bestValue,
        Number.POSITIVE_INFINITY,
        me,
      );
      if (v > bestValue) {
        best = move;
        bestValue = v;
      }
    }
    return best;
  };
}

export const STRATEGIES = {
  easy: { label: "CPU (Easy)", choose: minimax(1) },
  normal: { label: "CPU (Normal)", choose: minimax(4) },
  hard: { label: "CPU (Hard)", choose: minimax(10) },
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
 * `games` 回対戦させる。1 局終わるごとにそこまでの集計を返す。
 * 先手の有利不利を打ち消すため、先手を交互に入れ替える。
 */
export function* playMatch(
  strategies: readonly [Strategy, Strategy],
  games: number,
  rng: Rng,
): Generator<MatchResult> {
  const wins: [number, number] = [0, 0];
  const totals: [number, number] = [0, 0];
  for (let i = 0; i < games; i++) {
    const startingPlayer: PlayerId = i % 2 === 0 ? 0 : 1;
    const end = playOut(createGame(rng, startingPlayer), strategies, rng);
    const w = winner(end);
    if (w !== null) wins[w]++;
    totals[0] += score(end, 0).total;
    totals[1] += score(end, 1).total;
    const played = i + 1;
    yield {
      games: played,
      wins: [wins[0], wins[1]],
      averageScores: [totals[0] / played, totals[1] / played],
    };
  }
}

/** `games` 回対戦させた集計。 */
export function runMatch(
  strategies: readonly [Strategy, Strategy],
  games: number,
  rng: Rng,
): MatchResult {
  let result: MatchResult = {
    games: 0,
    wins: [0, 0],
    averageScores: [0, 0],
  };
  for (const r of playMatch(strategies, games, rng)) result = r;
  return result;
}
