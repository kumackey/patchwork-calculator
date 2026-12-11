import { type Patch, Patches } from "./Patch";

// ボード（キルト）を使わない簡易ルールのパッチワーク。
// パッチはどこにでも置けるとみなし、空きマスは 81 − 手に入れたパッチの合計マス数。
// 7×7 ボーナスは「合計マス数が先に BONUS_SIZE に達したプレイヤー」が得る。

export const TIME_TRACK_END = 53;
/** 通過するとボタン収入を得るマス。 */
export const BUTTON_INCOME_POSITIONS = [
  5, 11, 17, 23, 29, 35, 41, 47, 53,
] as const;
/** 最初に通過したプレイヤーが 1×1 パッチを得るマス。 */
export const LEATHER_PATCH_POSITIONS = [26, 32, 38, 44, 50] as const;
export const STARTING_BUTTONS = 5;
export const QUILT_CELLS = 81;
export const BONUS_SIZE = 55;
export const BONUS_POINTS = 7;

export type PlayerId = 0 | 1;

export interface PlayerState {
  readonly position: number;
  readonly buttons: number;
  readonly patches: readonly Patch[];
  /** 手に入れた 1×1 パッチの枚数。 */
  readonly leatherPatches: number;
}

export interface GameState {
  readonly players: readonly [PlayerState, PlayerState];
  /** パッチの輪。先頭がニュートラルトークンの次（時計回り）のパッチ。 */
  readonly circle: readonly Patch[];
  /** まだ誰も通過していない 1×1 パッチのマス。 */
  readonly leatherPositions: readonly number[];
  readonly bonusOwner: PlayerId | null;
  /** 同じマスに並んだとき、後から来た（上に乗った）プレイヤーが先に動く。 */
  readonly lastMover: PlayerId;
  /** 同点のときは先にゴールしたプレイヤーの勝ち。 */
  readonly firstFinisher: PlayerId | null;
}

export type Move =
  | { readonly type: "advance" }
  | { readonly type: "buy"; readonly patch: Patch };

/** 0 以上 1 未満の乱数を返す関数。 */
export type Rng = () => number;

/** シード付きの乱数（mulberry32）。同じシードなら同じ並びになる。 */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 一番小さい 2-1(2)+0 のパッチ。初期配置で輪の最後（トークンの直前）に置く。 */
function isSmallestPatch(patch: Patch): boolean {
  return patch.size === 2;
}

/**
 * 新しいゲーム。パッチの輪はシャッフルし、2 マスのパッチを最後に置く。
 * `startingPlayer` が最初の手番。
 */
export function createGame(rng: Rng, startingPlayer: PlayerId = 0): GameState {
  const others = shuffle(
    Patches.filter((p) => !isSmallestPatch(p)),
    rng,
  );
  const smallest = Patches.filter(isSmallestPatch);
  const player: PlayerState = {
    position: 0,
    buttons: STARTING_BUTTONS,
    patches: [],
    leatherPatches: 0,
  };
  return {
    players: [player, player],
    circle: [...others, ...smallest],
    leatherPositions: [...LEATHER_PATCH_POSITIONS],
    bonusOwner: null,
    lastMover: startingPlayer,
    firstFinisher: null,
  };
}

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a === undefined || b === undefined) continue;
    result[i] = b;
    result[j] = a;
  }
  return result;
}

export function other(player: PlayerId): PlayerId {
  return player === 0 ? 1 : 0;
}

export function isGameOver(state: GameState): boolean {
  return state.players.every((p) => p.position >= TIME_TRACK_END);
}

/** 手番のプレイヤー。時間トークンが後ろにいる方、同じマスなら上に乗った方。 */
export function currentPlayer(state: GameState): PlayerId {
  const [a, b] = state.players;
  if (a.position < b.position) return 0;
  if (b.position < a.position) return 1;
  return state.lastMover;
}

/** パッチの合計マス数（1×1 パッチを含む）。 */
export function filledCells(player: PlayerState): number {
  return (
    player.patches.reduce((sum, p) => sum + p.size, 0) + player.leatherPatches
  );
}

/** ボタン収入マスで得るボタン数（パッチに描かれたボタンの合計）。 */
export function income(player: PlayerState): number {
  return player.patches.reduce((sum, p) => sum + p.buttons, 0);
}

/** この位置より先にある（これから通過する）ボタン収入マスの数。 */
export function remainingIncomes(position: number): number {
  return BUTTON_INCOME_POSITIONS.filter((p) => p > position).length;
}

/** 輪の先頭 3 枚。買えるのはこの中から。 */
export function buyablePatches(state: GameState): readonly Patch[] {
  return state.circle.slice(0, 3);
}

export function canBuy(state: GameState, patch: Patch): boolean {
  const player = state.players[currentPlayer(state)];
  return (
    buyablePatches(state).includes(patch) &&
    player.buttons >= patch.buttonCost &&
    filledCells(player) + patch.size <= QUILT_CELLS
  );
}

/** 前進したときに進むマス数（= 得るボタン数）。 */
export function advanceDistance(state: GameState): number {
  const me = currentPlayer(state);
  const target = Math.min(
    state.players[other(me)].position + 1,
    TIME_TRACK_END,
  );
  return target - state.players[me].position;
}

export function legalMoves(state: GameState): Move[] {
  if (isGameOver(state)) return [];
  const buys: Move[] = buyablePatches(state)
    .filter((patch) => canBuy(state, patch))
    .map((patch) => ({ type: "buy", patch }));
  return [{ type: "advance" }, ...buys];
}

/** 手を 1 つ進めた新しい状態を返す。不正な手なら例外。 */
export function applyMove(state: GameState, move: Move): GameState {
  if (isGameOver(state)) throw new Error("The game is already over.");
  const me = currentPlayer(state);
  const before = state.players[me];
  let player: PlayerState;
  let circle = state.circle;
  let target: number;

  if (move.type === "advance") {
    const distance = advanceDistance(state);
    target = before.position + distance;
    player = {
      ...before,
      position: target,
      buttons: before.buttons + distance,
    };
  } else {
    const { patch } = move;
    if (!canBuy(state, patch)) {
      throw new Error(`Cannot buy ${patch.name}.`);
    }
    const index = circle.indexOf(patch);
    // 買ったパッチの位置へニュートラルトークンが移るので、手前のパッチは輪の後ろへ回る
    circle = [...circle.slice(index + 1), ...circle.slice(0, index)];
    target = Math.min(before.position + patch.timeCost, TIME_TRACK_END);
    player = {
      ...before,
      position: target,
      buttons: before.buttons - patch.buttonCost,
      patches: [...before.patches, patch],
    };
  }

  // 通過したマスの処理（パッチを置いてから進むので、収入には今買ったパッチも数える）
  const passed = (p: number) => before.position < p && p <= target;
  const incomes = BUTTON_INCOME_POSITIONS.filter(passed).length;
  player = { ...player, buttons: player.buttons + incomes * income(player) };

  const leathers = state.leatherPositions.filter(passed);
  const roomLeft = QUILT_CELLS - filledCells(player);
  const gained = Math.min(leathers.length, Math.max(roomLeft, 0));
  player = { ...player, leatherPatches: player.leatherPatches + gained };

  const bonusOwner =
    state.bonusOwner === null && filledCells(player) >= BONUS_SIZE
      ? me
      : state.bonusOwner;

  const firstFinisher =
    state.firstFinisher === null && target >= TIME_TRACK_END
      ? me
      : state.firstFinisher;

  const players: [PlayerState, PlayerState] =
    me === 0 ? [player, state.players[1]] : [state.players[0], player];

  return {
    players,
    circle,
    leatherPositions: state.leatherPositions.filter((p) => !passed(p)),
    bonusOwner,
    lastMover: me,
    firstFinisher,
  };
}

export interface ScoreBreakdown {
  readonly buttons: number;
  readonly emptyPenalty: number;
  readonly bonus: number;
  readonly total: number;
}

/** 得点 = ボタン − 2 × 空きマス + ボーナス。ゲーム途中なら「今終わったら」の得点。 */
export function score(state: GameState, player: PlayerId): ScoreBreakdown {
  const p = state.players[player];
  const emptyPenalty = 2 * Math.max(QUILT_CELLS - filledCells(p), 0);
  const bonus = state.bonusOwner === player ? BONUS_POINTS : 0;
  return {
    buttons: p.buttons,
    emptyPenalty,
    bonus,
    total: p.buttons - emptyPenalty + bonus,
  };
}

/** 勝者。同点なら先にゴールした方。ゲームが終わっていなければ null。 */
export function winner(state: GameState): PlayerId | null {
  if (!isGameOver(state)) return null;
  const a = score(state, 0).total;
  const b = score(state, 1).total;
  if (a > b) return 0;
  if (b > a) return 1;
  return state.firstFinisher ?? 0;
}
