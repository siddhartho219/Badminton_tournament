import { emptyState, type MatchState } from "../types";

const isFiniteNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * Adapter-independent normalizer turning any raw record (localStorage JSON,
 * Firestore document, or Supabase Postgres row) into a safe MatchState.
 */
export function normalize(input: unknown): MatchState {
  if (!input || typeof input !== "object") return emptyState();
  const d = input as Record<string, unknown>;

  const nestedManual =
    d.manual && typeof d.manual === "object"
      ? (d.manual as { a?: unknown; b?: unknown })
      : null;

  let manual: { a: number; b: number } | null = null;
  if (nestedManual && isFiniteNum(nestedManual.a) && isFiniteNum(nestedManual.b)) {
    manual = { a: nestedManual.a, b: nestedManual.b };
  } else if (isFiniteNum(d.manual_a) && isFiniteNum(d.manual_b)) {
    manual = { a: d.manual_a, b: d.manual_b };
  }

  const rawServer = d.firstServer ?? d.first_server;
  const rawTeamA = d.teamA ?? d.team_a;
  const rawTeamB = d.teamB ?? d.team_b;

  return {
    ...emptyState(),
    started: d.started === true,
    events: typeof d.events === "string" ? d.events.replace(/[^ab]/g, "") : "",
    firstServer: rawServer === "b" ? "b" : "a",
    manual,
    teamA: typeof rawTeamA === "string" && rawTeamA.length > 0 ? rawTeamA : null,
    teamB: typeof rawTeamB === "string" && rawTeamB.length > 0 ? rawTeamB : null,
  };
}

export interface SupabaseMatchRow {
  season: number;
  id: string;
  started: boolean;
  events: string;
  first_server: "a" | "b";
  manual_a: number | null;
  manual_b: number | null;
  team_a: string | null;
  team_b: string | null;
  updated_at: string;
}

/** Convert a normalized MatchState into a row for `public.matches` in Postgres. */
export function toSupabaseRow(
  season: string,
  matchId: string,
  state: MatchState,
  updatedAt = new Date().toISOString(),
): SupabaseMatchRow {
  return {
    season: Number(season),
    id: matchId,
    started: state.started === true,
    events: state.events.replace(/[^ab]/g, ""),
    first_server: state.firstServer === "b" ? "b" : "a",
    manual_a: state.manual ? state.manual.a : null,
    manual_b: state.manual ? state.manual.b : null,
    team_a: state.teamA ?? null,
    team_b: state.teamB ?? null,
    updated_at: updatedAt,
  };
}
