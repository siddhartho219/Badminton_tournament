export type SeasonStatus = "live" | "done" | "coming";

/**
 * Multi-season summary shape matching the `seasons/{year}` collection layout.
 * Only the active season is populated from live data; future years are empty slots.
 */
export interface SeasonSummary {
  year: string;
  /** Storage path namespace for this season (`seasons/{year}`). */
  path: string;
  status: SeasonStatus;
  champion: string | null;
  runnerUp: string | null;
  matchesPlayed: number;
  totalMatches: number;
}

export const UPCOMING_SEASONS = ["2027", "2028"] as const;

export interface CurrentSeasonInput {
  year: string;
  champion: string | null;
  runnerUp: string | null;
  matchesPlayed: number;
  totalMatches: number;
}

/** Build the ordered season timeline with the real current season and empty upcoming slots. */
export function buildSeasonTimeline(
  current: CurrentSeasonInput,
  upcomingYears: readonly string[] = UPCOMING_SEASONS,
): SeasonSummary[] {
  const realEntry: SeasonSummary = {
    year: current.year,
    path: `seasons/${current.year}`,
    status: current.champion ? "done" : "live",
    champion: current.champion,
    runnerUp: current.runnerUp,
    matchesPlayed: current.matchesPlayed,
    totalMatches: current.totalMatches,
  };

  const futureEntries: SeasonSummary[] = upcomingYears
    .filter((y) => y !== current.year)
    .map((year) => ({
      year,
      path: `seasons/${year}`,
      status: "coming" as const,
      champion: null,
      runnerUp: null,
      matchesPlayed: 0,
      totalMatches: 0,
    }));

  return [realEntry, ...futureEntries];
}
