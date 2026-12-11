import { useEffect, useRef, useState } from "react";
import {
  advanceDistance,
  applyMove,
  BONUS_SIZE,
  BUTTON_INCOME_POSITIONS,
  buyablePatches,
  canBuy,
  createGame,
  currentPlayer,
  filledCells,
  type GameState,
  income,
  isGameOver,
  LEATHER_PATCH_POSITIONS,
  type Move,
  type PlayerId,
  QUILT_CELLS,
  remainingIncomes,
  score,
  TIME_TRACK_END,
  winner,
} from "./game";
import { type Patch, Patches, REMAINING_INCOME_TIMES } from "./Patch";
import { PatchSVG } from "./PatchSVG";
import {
  isStrategyKey,
  type MatchResult,
  playMatch,
  STRATEGIES,
  type StrategyKey,
} from "./strategies";

type Controller = "human" | StrategyKey;

const CONTROLLERS: readonly { value: Controller; label: string }[] = [
  { value: "human", label: "Human" },
  ...Object.entries(STRATEGIES).flatMap(([key, { label }]) =>
    isStrategyKey(key) ? [{ value: key, label }] : [],
  ),
];

const PLAYER_IDS = [0, 1] as const satisfies readonly PlayerId[];
const PLAYER_NAMES = ["Player 1", "Player 2"] as const;
const CPU_DELAY_MS = 500;
const MATCH_GAMES = 1000;
/** Hard は 1 手に数 ms かかるので、対戦の回数を減らす。 */
const HARD_MATCH_GAMES = 100;
/** 対戦中もこの間隔で画面を更新し、操作を受け付ける。 */
const MATCH_FRAME_MS = 50;

function toController(value: string): Controller {
  return isStrategyKey(value) ? value : "human";
}

interface LogEntry {
  readonly player: PlayerId;
  readonly text: string;
}

export function Simulator() {
  const [controllers, setControllers] = useState<[Controller, Controller]>([
    "human",
    "normal",
  ]);
  const [state, setState] = useState<GameState>(() => createGame(Math.random));
  const [log, setLog] = useState<LogEntry[]>([]);
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [matching, setMatching] = useState(false);
  // 実行中の対戦の番号。変わったら古い対戦は打ち切る
  const matchRun = useRef(0);

  useEffect(() => {
    return () => {
      matchRun.current++;
    };
  }, []);

  const over = isGameOver(state);
  const turn = currentPlayer(state);
  const turnController = controllers[turn];
  const bothCpu = controllers.every((c) => c !== "human");
  const matchGames = controllers.includes("hard")
    ? HARD_MATCH_GAMES
    : MATCH_GAMES;

  const play = (move: Move) => {
    const next = applyMove(state, move);
    setLog([{ player: turn, text: describeMove(state, next, move) }, ...log]);
    setState(next);
  };

  useEffect(() => {
    if (over || turnController === "human") return;
    const timer = setTimeout(() => {
      const move = STRATEGIES[turnController].choose(state, Math.random);
      const next = applyMove(state, move);
      setLog((prev) => [
        { player: turn, text: describeMove(state, next, move) },
        ...prev,
      ]);
      setState(next);
    }, CPU_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state, over, turn, turnController]);

  // CPU 同士のときは 1 手ずつ待たずに最後まで進められる
  const finishGame = () => {
    let s = state;
    const entries: LogEntry[] = [];
    while (!isGameOver(s)) {
      const me = currentPlayer(s);
      const c = controllers[me];
      if (c === "human") break;
      const move = STRATEGIES[c].choose(s, Math.random);
      const next = applyMove(s, move);
      entries.unshift({ player: me, text: describeMove(s, next, move) });
      s = next;
    }
    setLog([...entries, ...log]);
    setState(s);
  };

  const newGame = () => {
    setState(createGame(Math.random));
    setLog([]);
  };

  const setController = (player: PlayerId, value: Controller) => {
    setControllers(
      player === 0 ? [value, controllers[1]] : [controllers[0], value],
    );
    matchRun.current++;
    setMatching(false);
    setMatch(null);
  };

  const runCpuMatch = async () => {
    const [a, b] = controllers;
    if (a === "human" || b === "human") return;
    const run = ++matchRun.current;
    setMatching(true);
    setMatch(null);
    const games = playMatch(
      [STRATEGIES[a].choose, STRATEGIES[b].choose],
      matchGames,
      Math.random,
    );
    let frameStart = performance.now();
    for (const result of games) {
      setMatch(result);
      if (performance.now() - frameStart < MATCH_FRAME_MS) continue;
      await new Promise((resolve) => setTimeout(resolve));
      if (matchRun.current !== run) return;
      frameStart = performance.now();
    }
    setMatching(false);
  };

  return (
    <div className="sim">
      <details className="sim-rules">
        <summary>Simplified rules</summary>
        <ul>
          <li>
            No quilt board: every patch fits. Empty spaces = {QUILT_CELLS} −
            total size of your patches.
          </li>
          <li>
            The 7×7 bonus goes to the first player whose patches total{" "}
            {BONUS_SIZE} spaces or more.
          </li>
          <li>
            Score = buttons − 2 × empty spaces (+7 bonus). Ties go to the player
            who reached the end first.
          </li>
        </ul>
      </details>

      <div className="App-controls">
        {PLAYER_IDS.map((id) => {
          return (
            <label key={id} className="App-control">
              <span className="App-control-label">{PLAYER_NAMES[id]}</span>
              <select
                className="sim-select"
                value={controllers[id]}
                onChange={(e) =>
                  setController(id, toController(e.target.value))
                }
              >
                {CONTROLLERS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
        <button type="button" className="sim-button" onClick={newGame}>
          New game
        </button>
      </div>

      <TimeTrack state={state} />

      <div className="sim-players">
        {PLAYER_IDS.map((id) => {
          return (
            <PlayerPanel
              key={id}
              name={PLAYER_NAMES[id]}
              state={state}
              player={id}
              active={!over && turn === id}
            />
          );
        })}
      </div>

      {over ? (
        <Result state={state} />
      ) : (
        <section aria-label="Turn">
          <h2 className="App-section-title">
            {PLAYER_NAMES[turn]}'s turn
            {turnController !== "human" && " (CPU is thinking…)"}
          </h2>
          {bothCpu && (
            <p>
              <button type="button" className="sim-button" onClick={finishGame}>
                Finish game
              </button>
            </p>
          )}
          <TurnOptions
            state={state}
            disabled={turnController !== "human"}
            onMove={play}
          />
        </section>
      )}

      <h2 className="App-section-title App-section-title-spaced">
        Upcoming patches
      </h2>
      <ul className="placed-list" aria-label="Upcoming patches">
        {state.circle.slice(3).map((patch) => (
          <li key={patch.name} className="sim-upcoming" title={patch.name}>
            <PatchSVG patch={patch} />
            <PatchCost patch={patch} />
          </li>
        ))}
      </ul>

      {log.length > 0 && (
        <>
          <h2 className="App-section-title App-section-title-spaced">Log</h2>
          <ol className="sim-log" reversed aria-label="Log">
            {log.map((entry, i) => (
              <li key={log.length - i}>
                <strong>{PLAYER_NAMES[entry.player]}</strong> {entry.text}
              </li>
            ))}
          </ol>
        </>
      )}

      {bothCpu && (
        <section className="sim-match">
          <h2 className="App-section-title App-section-title-spaced">
            CPU vs CPU
          </h2>
          <button
            type="button"
            className="sim-button"
            onClick={runCpuMatch}
            disabled={matching}
          >
            Run {matchGames} games
          </button>
          {matching && match && (
            <p role="status">
              Playing… {match.games}/{matchGames}
            </p>
          )}
          {match && <MatchSummary match={match} controllers={controllers} />}
        </section>
      )}
    </div>
  );
}

function describeMove(before: GameState, after: GameState, move: Move): string {
  const me = currentPlayer(before);
  const b = before.players[me];
  const a = after.players[me];
  const parts = [
    move.type === "advance"
      ? `advanced ${a.position - b.position}`
      : `bought ${move.patch.name}`,
  ];
  const incomes = BUTTON_INCOME_POSITIONS.filter(
    (p) => b.position < p && p <= a.position,
  ).length;
  if (incomes > 0) parts.push(`income +${incomes * income(a)}`);
  if (a.leatherPatches > b.leatherPatches) parts.push("got a 1×1 patch");
  if (before.bonusOwner === null && after.bonusOwner === me) {
    parts.push("got the bonus");
  }
  parts.push(`→ ${a.position}/${TIME_TRACK_END}, 🔵${a.buttons}`);
  return parts.join(", ");
}

function TimeTrack({ state }: { state: GameState }) {
  const cells = Array.from({ length: TIME_TRACK_END + 1 }, (_, i) => i);
  return (
    <ol className="sim-track" aria-label="Time track">
      {cells.map((pos) => {
        const isIncome = BUTTON_INCOME_POSITIONS.some((p) => p === pos);
        const isLeather =
          LEATHER_PATCH_POSITIONS.some((p) => p === pos) &&
          state.leatherPositions.includes(pos);
        const tokens = PLAYER_IDS.flatMap((id) =>
          state.players[id].position === pos ? [id + 1] : [],
        );
        const className = [
          "sim-track-cell",
          isIncome && "is-income",
          isLeather && "is-leather",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <li key={pos} className={className} title={`${pos}`}>
            {tokens.map((n) => (
              <span key={n} className={`sim-token sim-token-${n}`}>
                {n}
              </span>
            ))}
          </li>
        );
      })}
    </ol>
  );
}

interface PlayerPanelProps {
  name: string;
  state: GameState;
  player: PlayerId;
  active: boolean;
}

function PlayerPanel({ name, state, player, active }: PlayerPanelProps) {
  const p = state.players[player];
  const filled = filledCells(p);
  return (
    <section
      className={`sim-player${active ? " is-active" : ""}`}
      aria-label={name}
    >
      <h3 className="sim-player-name">
        {name}
        {state.bonusOwner === player && " 🏅"}
      </h3>
      <dl className="patch-stats">
        <Stat label="Time" value={`${p.position}/${TIME_TRACK_END}`} />
        <Stat label="Buttons" value={p.buttons} />
        <Stat label="Income" value={income(p)} />
        <Stat label="Size" value={`${filled}/${QUILT_CELLS}`} />
        <Stat label="Score now" value={score(state, player).total} />
      </dl>
      <div className="sim-bar" title={`Bonus at ${BONUS_SIZE}`}>
        <div
          className="sim-bar-fill"
          style={{
            width: `${(Math.min(filled, QUILT_CELLS) / QUILT_CELLS) * 100}%`,
          }}
        />
        <div
          className="sim-bar-mark"
          style={{ left: `${(BONUS_SIZE / QUILT_CELLS) * 100}%` }}
        />
      </div>
      {p.patches.length > 0 && (
        <ul className="sim-owned">
          {p.patches.map((patch) => (
            <li key={patch.name} title={patch.name}>
              <PatchSVG patch={patch} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="patch-stat">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

interface TurnOptionsProps {
  state: GameState;
  disabled: boolean;
  onMove: (move: Move) => void;
}

function TurnOptions({ state, disabled, onMove }: TurnOptionsProps) {
  const position = state.players[currentPlayer(state)].position;
  const remaining =
    REMAINING_INCOME_TIMES.find((t) => t === remainingIncomes(position)) ?? 1;
  const distance = advanceDistance(state);
  return (
    <ul className="patch-list">
      {buyablePatches(state).map((patch) => (
        <BuyCard
          key={patch.name}
          patch={patch}
          evaluation={patch.evaluation(remaining, Patches)}
          profit={patch.profit(remaining)}
          disabled={disabled || !canBuy(state, patch)}
          onBuy={() => onMove({ type: "buy", patch })}
        />
      ))}
      <li className="patch-card sim-advance">
        <span className="patch-name">Advance</span>
        <p className="sim-advance-text">
          Move {distance} {distance === 1 ? "space" : "spaces"} and get{" "}
          {distance} {distance === 1 ? "button" : "buttons"}
        </p>
        <button
          type="button"
          className="sim-button"
          disabled={disabled}
          onClick={() => onMove({ type: "advance" })}
        >
          Advance (+{distance})
        </button>
      </li>
    </ul>
  );
}

interface BuyCardProps {
  patch: Patch;
  evaluation: number;
  profit: number;
  disabled: boolean;
  onBuy: () => void;
}

function BuyCard({ patch, evaluation, profit, disabled, onBuy }: BuyCardProps) {
  return (
    <li className="patch-card">
      <span className="patch-name">{patch.name}</span>
      <div className="patch-shape">
        <PatchSVG patch={patch} />
      </div>
      <PatchCost patch={patch} />
      <dl className="patch-stats">
        <Stat label="Eval" value={Math.floor(evaluation * 100) / 100} />
        <Stat label="Profit" value={profit} />
      </dl>
      <button
        type="button"
        className="sim-button"
        disabled={disabled}
        onClick={onBuy}
        aria-label={`Buy ${patch.name}`}
      >
        Buy
      </button>
    </li>
  );
}

function PatchCost({ patch }: { patch: Patch }) {
  return (
    <div className="patch-cost">
      <span title="Button cost">
        <span aria-hidden="true">🔵</span>
        <span className="sr-only">Button cost</span> {patch.buttonCost}
      </span>
      <span title="Time cost">
        <span aria-hidden="true">⌛</span>
        <span className="sr-only">Time cost</span> {patch.timeCost}
      </span>
    </div>
  );
}

function Result({ state }: { state: GameState }) {
  const w = winner(state);
  return (
    <section className="sim-result" aria-label="Result">
      <h2 className="App-section-title">
        Game over — {w === null ? "" : `${PLAYER_NAMES[w]} wins!`}
      </h2>
      <table className="sim-table">
        <thead>
          <tr>
            <th />
            <th>Buttons</th>
            <th>Empty ×2</th>
            <th>Bonus</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {PLAYER_IDS.map((id) => {
            const s = score(state, id);
            return (
              <tr key={id}>
                <th>{PLAYER_NAMES[id]}</th>
                <td>{s.buttons}</td>
                <td>−{s.emptyPenalty}</td>
                <td>{s.bonus}</td>
                <td>
                  <strong>{s.total}</strong>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

interface MatchSummaryProps {
  match: MatchResult;
  controllers: readonly [Controller, Controller];
}

function MatchSummary({ match, controllers }: MatchSummaryProps) {
  return (
    <table className="sim-table" aria-label="Match result">
      <thead>
        <tr>
          <th />
          <th>Strategy</th>
          <th>Wins</th>
          <th>Win rate</th>
          <th>Avg score</th>
        </tr>
      </thead>
      <tbody>
        {PLAYER_IDS.map((id) => {
          const c = controllers[id];
          const wins = match.wins[id];
          return (
            <tr key={id}>
              <th>{PLAYER_NAMES[id]}</th>
              <td>{c === "human" ? "Human" : STRATEGIES[c].label}</td>
              <td>{wins}</td>
              <td>{((wins / match.games) * 100).toFixed(1)}%</td>
              <td>{match.averageScores[id].toFixed(1)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
