import {
  applyMove,
  BONUS_POINTS,
  BONUS_SIZE,
  buyablePatches,
  createGame,
  currentPlayer,
  type GameState,
  isGameOver,
  legalMoves,
  type PlayerState,
  QUILT_CELLS,
  STARTING_BUTTONS,
  score,
  seededRng,
  TIME_TRACK_END,
  winner,
} from "./game";
import { type Patch, Patches } from "./Patch";
import {
  estimatedScore,
  minimax,
  timeHorizon,
  playMatch,
  playOut,
  runMatch,
  STRATEGIES,
} from "./strategies";

function patchNamed(name: string): Patch {
  const patch = Patches.find((p) => p.name === name);
  assert.isDefined(patch);
  return patch;
}

function player(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    position: 0,
    buttons: STARTING_BUTTONS,
    patches: [],
    leatherPatches: 0,
    ...overrides,
  };
}

function game(overrides: Partial<GameState> = {}): GameState {
  return { ...createGame(seededRng(1)), ...overrides };
}

test("新しいゲームは 33 枚の輪で、2 マスのパッチが最後", () => {
  const state = createGame(seededRng(42));
  expect(state.circle).toHaveLength(Patches.length);
  expect(state.circle[state.circle.length - 1]?.size).toBe(2);
  expect(buyablePatches(state)).toHaveLength(3);
  expect(currentPlayer(state)).toBe(0);
  expect(currentPlayer(createGame(seededRng(42), 1))).toBe(1);
});

test("同じシードなら同じ並び", () => {
  expect(createGame(seededRng(7)).circle).toEqual(
    createGame(seededRng(7)).circle,
  );
});

test("手番は後ろにいる方、同じマスなら後から来た方", () => {
  const state = game({
    players: [player({ position: 3 }), player({ position: 5 })],
  });
  expect(currentPlayer(state)).toBe(0);
  const tied = game({
    players: [player({ position: 5 }), player({ position: 5 })],
    lastMover: 1,
  });
  expect(currentPlayer(tied)).toBe(1);
});

test("前進すると相手の 1 マス先まで進み、進んだマス数のボタンを得る", () => {
  const state = game({
    players: [player({ position: 0 }), player({ position: 3 })],
  });
  const next = applyMove(state, { type: "advance" });
  expect(next.players[0].position).toBe(4);
  expect(next.players[0].buttons).toBe(STARTING_BUTTONS + 4);
  expect(currentPlayer(next)).toBe(1);
});

test("買うとボタンを払い、時間を進め、輪が回る", () => {
  const [a, b, target, ...rest] = Patches.filter((p) => p.timeCost < 5);
  assert.isDefined(a);
  assert.isDefined(b);
  assert.isDefined(target);
  const state = game({
    circle: [a, b, target, ...rest],
    players: [player({ buttons: 20 }), player({ position: 10 })],
  });
  const next = applyMove(state, { type: "buy", patch: target });
  expect(next.players[0].buttons).toBe(20 - target.buttonCost);
  expect(next.players[0].position).toBe(target.timeCost);
  expect(next.players[0].patches).toEqual([target]);
  // 買ったパッチの次が先頭になり、飛ばしたパッチは最後に回る
  expect(next.circle).toEqual([...rest, a, b]);
});

test("買えないパッチ（ボタン不足・輪の 4 枚目以降）は選べない", () => {
  const expensive = patchNamed("10-3(5)+2");
  const state = game({
    circle: [expensive, ...Patches.filter((p) => p !== expensive)],
  });
  expect(
    legalMoves(state).some((m) => m.type === "buy" && m.patch === expensive),
  ).toBe(false);
  expect(() => applyMove(state, { type: "buy", patch: expensive })).toThrow();
  const fourth = state.circle[3];
  assert.isDefined(fourth);
  expect(() => applyMove(state, { type: "buy", patch: fourth })).toThrow();
});

test("ボタン収入マスを通過すると、今買ったパッチも含めて収入を得る", () => {
  const patch = patchNamed("5-4(5)+2"); // ボタン 2
  const state = game({
    circle: [patch, ...Patches.filter((p) => p !== patch)],
    players: [
      player({ position: 3, buttons: 10, patches: [patchNamed("7-6(4)+3")] }),
      player({ position: 10 }),
    ],
  });
  const next = applyMove(state, { type: "buy", patch });
  // 3 → 7 でマス 5 を通過。収入 = 3 + 2
  expect(next.players[0].position).toBe(7);
  expect(next.players[0].buttons).toBe(10 - 5 + 5);
});

test("1×1 パッチは最初に通過したプレイヤーだけが得る", () => {
  const state = game({
    players: [player({ position: 25 }), player({ position: 26 })],
  });
  const next = applyMove(state, { type: "advance" });
  expect(next.players[0].leatherPatches).toBe(1);
  expect(next.leatherPositions).not.toContain(26);
  const later = applyMove(
    { ...next, players: [next.players[0], player({ position: 20 })] },
    { type: "advance" },
  );
  expect(later.players[1].leatherPatches).toBe(0);
});

test(`合計 ${BONUS_SIZE} マスに先に達したプレイヤーがボーナスを得る`, () => {
  const big = Patches.filter((p) => p.size >= 5).slice(0, 10);
  const owned = big.slice(0, -1);
  const last = big[big.length - 1];
  assert.isDefined(last);
  const size = owned.reduce((s, p) => s + p.size, 0);
  const leatherPatches = BONUS_SIZE - size - last.size;
  const state = game({
    circle: [last, ...Patches.filter((p) => !big.includes(p))],
    players: [
      player({ buttons: 20, patches: owned, leatherPatches }),
      player({ position: 30 }),
    ],
  });
  const next = applyMove(state, { type: "buy", patch: last });
  expect(next.bonusOwner).toBe(0);
  expect(score(next, 0).bonus).toBe(BONUS_POINTS);
});

test("得点 = ボタン − 2 × 空きマス + ボーナス", () => {
  const state = game({
    players: [
      player({
        buttons: 30,
        leatherPatches: 1,
        patches: [patchNamed("2-1(2)+0")],
      }),
      player(),
    ],
    bonusOwner: 0,
  });
  expect(score(state, 0)).toEqual({
    buttons: 30,
    emptyPenalty: 2 * (QUILT_CELLS - 3),
    bonus: BONUS_POINTS,
    total: 30 - 2 * (QUILT_CELLS - 3) + BONUS_POINTS,
  });
});

test("両者がゴールしたら終了。同点なら先にゴールした方の勝ち", () => {
  const state = game({
    players: [
      player({ position: TIME_TRACK_END }),
      player({ position: TIME_TRACK_END }),
    ],
    firstFinisher: 1,
  });
  expect(isGameOver(state)).toBe(true);
  expect(legalMoves(state)).toEqual([]);
  expect(winner(state)).toBe(1);
});

test("CPU 同士で最後まで遊べる", () => {
  // 全組み合わせだと Hard（1 局約 1 秒）が何度も絡んで遅いので、各 CPU を両方の席で 1 局ずつ
  const rng = seededRng(123);
  const random = STRATEGIES.random.choose;
  for (const { choose } of Object.values(STRATEGIES)) {
    for (const pair of [
      [choose, random],
      [random, choose],
    ] as const) {
      const end = playOut(createGame(rng), pair, rng);
      expect(isGameOver(end)).toBe(true);
      expect(winner(end)).not.toBeNull();
    }
  }
});

test("対戦の集計", () => {
  const result = runMatch(
    [STRATEGIES.evaluation.choose, STRATEGIES.random.choose],
    20,
    seededRng(5),
  );
  expect(result.wins[0] + result.wins[1]).toBe(20);
  expect(result.wins[0]).toBeGreaterThan(result.wins[1]);
});

test("見込み得点は今の得点に残りの収入と残り時間を足したもの", () => {
  const patch = patchNamed("2-2(4)+0");
  const state = game({
    players: [
      player({ position: 50, buttons: 10, patches: [patchNamed("3-2(4)+1")] }),
      player({ position: 0, buttons: 0, patches: [patch] }),
    ],
  });
  // 収入 1 × 残り 1 回 + 残り 3 マス
  expect(estimatedScore(state, 0)).toBe(score(state, 0).total + 1 + 3);
  // 収入 0 + 残り 53 マス
  expect(estimatedScore(state, 1)).toBe(score(state, 1).total + 53);
});

test("min-max 法の CPU は終局で勝てる手を選ぶ", () => {
  // 相手はもうゴールしていて、前進だと同点で負け（先にゴールした方の勝ち）、買えば勝ち
  const patch = patchNamed("2-2(4)+0");
  const state = game({
    players: [
      player({ position: TIME_TRACK_END - 1, buttons: 2 }),
      player({ position: TIME_TRACK_END, buttons: 3 }),
    ],
    circle: [patch, ...Patches.filter((p) => p !== patch)],
    leatherPositions: [],
    firstFinisher: 1,
  });
  for (const strategy of [minimax(1), minimax(4), timeHorizon(1, 0)]) {
    const move = strategy(state, seededRng(1));
    expect(move.type).toBe("buy");
    expect(winner(applyMove(state, move))).toBe(0);
  }
});

test("時間マスで読む CPU は手数で読む CPU に勝ち越す", () => {
  // 計算量が同じくらいの組み合わせ（時間マスの方が少し軽い）
  const result = runMatch([timeHorizon(9, 0), minimax(6)], 20, seededRng(3));
  expect(result.wins[0]).toBeGreaterThan(result.wins[1]);
});

test("深く読む CPU ほど強い", () => {
  const result = runMatch(
    [STRATEGIES.normal.choose, STRATEGIES.easy.choose],
    20,
    seededRng(3),
  );
  expect(result.wins[0]).toBeGreaterThan(result.wins[1]);
});

test("対戦は 1 局ごとに途中の集計を返す", () => {
  const steps = [
    ...playMatch(
      [STRATEGIES.easy.choose, STRATEGIES.random.choose],
      3,
      seededRng(1),
    ),
  ];
  expect(steps.map((r) => r.games)).toEqual([1, 2, 3]);
  expect(steps[2]?.wins.reduce((a, b) => a + b)).toBe(3);
});
