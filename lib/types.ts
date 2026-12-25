export type Side = "a" | "b";
export type GroupId = "A" | "B";
export type Stage = "group" | "sf" | "final";
export type Status = "scheduled" | "live" | "done";

export interface Team {
  id: string;
  group: GroupId;
  bn: string;
  en: string;
}

/** Where a knockout slot gets its team from. */
export type SlotSource =
  | { kind: "rank"; group: GroupId; rank: 1 | 2 }
  | { kind: "winner"; match: string };

/** Static definition of a match: who/when. Never changes during the tournament. */
export interface MatchDef {
  id: string;
  no: number;
  stage: Stage;
  group?: GroupId;
  day: string; // YYYY-MM-DD
  slot: number; // 1-based position within the day
  teamA?: string; // group matches: fixed team ids
  teamB?: string;
  from?: { a: SlotSource; b: SlotSource }; // knockout matches
}

/**
 * The only data stored in the database per match. Everything else
 * (score, winner, status, server, standings) is derived from it.
 */
export interface MatchState {
  started: boolean;
  /** One char per rally: "a" or "b" = side that won the rally. */
  events: string;
  firstServer: Side;
  /** Final score entered by hand (when rallies were not tracked live). */
  manual: { a: number; b: number } | null;
  /** Organizer override for knockout slots (e.g. after a play-off). */
  teamA: string | null;
  teamB: string | null;
  /** Optional organizer schedule date override (YYYY-MM-DD). */
  dateOverride?: string | null;
  /** Optional organizer schedule time override (HH:mm in Asia/Dhaka 24h). */
  timeOverride?: string | null;
  /** True when organizer marks a scheduled match as postponed. */
  postponed?: boolean;
  /** Unix ms timestamp recorded when organizer taps Start Match (or first rally). */
  startedAt?: number | null;
}

export const emptyState = (): MatchState => ({
  started: false,
  events: "",
  firstServer: "a",
  manual: null,
  teamA: null,
  teamB: null,
  dateOverride: null,
  timeOverride: null,
  postponed: false,
  startedAt: null,
});
