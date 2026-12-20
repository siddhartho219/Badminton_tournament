import type { Side } from "./types";

/**
 * Local rules (as given by the organizers):
 *  - One game, first to 15 wins. No deuce / win-by-2.
 *  - If a side is on 14 and the other side wins the rally, the other side
 *    gets +1 AND the side on 14 drops to 13 (unless that +1 wins the game).
 *  - Serve passes after every 2 serves, whoever wins the rallies.
 * Consequence: both sides can never be on 14 at once, so the loser's final
 * score is always 0..13.
 */
export const TARGET = 15;
export const PENALTY_AT = 14;

export interface GameState {
  a: number;
  b: number;
  rallies: number;
  winner: Side | null;
}

export const initialGame = (): GameState => ({ a: 0, b: 0, rallies: 0, winner: null });

const other = (s: Side): Side => (s === "a" ? "b" : "a");

export function applyRally(state: GameState, winner: Side): GameState {
  if (state.winner) return state;
  const loser = other(winner);
  const next: GameState = { ...state, rallies: state.rallies + 1 };
  next[winner] = state[winner] + 1;
  if (next[winner] >= TARGET) {
    next.winner = winner;
    return next;
  }
  if (state[loser] === PENALTY_AT) next[loser] = PENALTY_AT - 1;
  return next;
}

/** Rebuild a game from its rally log. Extra rallies after the win are ignored. */
export function replay(events: string): GameState {
  let g = initialGame();
  for (const ch of events) {
    if (ch === "a" || ch === "b") g = applyRally(g, ch);
  }
  return g;
}

/** Who is serving now, given who served first. Two serves each, alternating. */
export function serverOf(firstServer: Side, rallies: number): Side {
  return Math.floor(rallies / 2) % 2 === 0 ? firstServer : other(firstServer);
}

export type Callout = { kind: "hope" | "gameBall"; sides: Side[] } | null;

/** 14 = game ball, 13 = hope ball (game ball takes priority). */
export function calloutOf(g: Pick<GameState, "a" | "b" | "winner">): Callout {
  if (g.winner) return null;
  const on14 = (["a", "b"] as Side[]).filter((s) => g[s] === PENALTY_AT);
  if (on14.length) return { kind: "gameBall", sides: on14 };
  const on13 = (["a", "b"] as Side[]).filter((s) => g[s] === PENALTY_AT - 1);
  if (on13.length) return { kind: "hope", sides: on13 };
  return null;
}

/** A hand-entered final score must be 15 for the winner and 0..13 for the loser. */
export function isValidFinalScore(a: number, b: number): boolean {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return false;
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  return hi === TARGET && lo >= 0 && lo <= PENALTY_AT - 1;
}
