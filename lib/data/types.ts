import type { MatchState } from "../types";

export type BackendMode = "local" | "firebase" | "supabase";

export type MatchesMap = Record<string, MatchState>;

/**
 * Storage-agnostic match repository.
 * Only raw rally logs and minimal metadata are persisted; scores and standings stay derived.
 */
export interface TournamentRepository {
  readonly mode: BackendMode;
  subscribe: (
    season: string,
    cb: (states: MatchesMap) => void,
    onError?: (err: Error) => void,
  ) => () => void;
  save: (season: string, matchId: string, state: MatchState) => Promise<void>;
  /** Optional local-only helper to clear browser data. */
  reset?: (season: string) => void;
}

export interface AuthUser {
  email: string | null;
}

export interface AuthAdapter {
  readonly mode: BackendMode;
  subscribe: (cb: (user: AuthUser | null) => void) => () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}
