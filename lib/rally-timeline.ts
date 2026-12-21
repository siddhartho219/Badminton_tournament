import { applyRally, initialGame, PENALTY_AT, serverOf } from "./rules";
import type { Side } from "./types";

export interface RallyStep {
  /** 1-based rally index. */
  index: number;
  winner: Side;
  server: Side;
  scoreA: number;
  scoreB: number;
  /** Set when the opposing side dropped from 14 -> 13 on this rally. */
  penaltyDrop: Side | null;
  winningPoint: boolean;
}

/**
 * Derive the full rally-by-rally timeline directly from the stored `events` string
 * and `firstServer`. Stops once a winner is reached (matches `replay()` in lib/rules.ts).
 */
export function buildRallyTimeline(events: string, firstServer: Side): RallyStep[] {
  const steps: RallyStep[] = [];
  let game = initialGame();

  for (const ch of events) {
    if (ch !== "a" && ch !== "b") continue;
    if (game.winner) break;

    const server = serverOf(firstServer, game.rallies);
    const prev = game;
    const next = applyRally(prev, ch);

    let penaltyDrop: Side | null = null;
    if (prev.a === PENALTY_AT && next.a === PENALTY_AT - 1) penaltyDrop = "a";
    else if (prev.b === PENALTY_AT && next.b === PENALTY_AT - 1) penaltyDrop = "b";

    steps.push({
      index: next.rallies,
      winner: ch,
      server,
      scoreA: next.a,
      scoreB: next.b,
      penaltyDrop,
      winningPoint: next.winner !== null,
    });

    game = next;
  }

  return steps;
}
