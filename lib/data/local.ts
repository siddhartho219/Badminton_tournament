import { normalize } from "./normalize";
import type { AuthAdapter, MatchesMap, TournamentRepository } from "./types";

const keyOf = (season: string) => `ramkanai:${season}`;

function readLocal(season: string): MatchesMap {
  try {
    const raw = localStorage.getItem(keyOf(season));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, normalize(v)]));
  } catch {
    return {};
  }
}

function writeLocal(season: string, states: MatchesMap): void {
  try {
    localStorage.setItem(keyOf(season), JSON.stringify(states));
  } catch {
    /* storage full or blocked */
  }
}

/** Browser-only localStorage repository (zero cloud setup for development). */
export function createLocalRepository(): TournamentRepository {
  const listeners = new Map<string, Set<(states: MatchesMap) => void>>();

  const notify = (season: string, states: MatchesMap) => {
    listeners.get(season)?.forEach((cb) => cb(states));
  };

  return {
    mode: "local",
    subscribe(season, cb) {
      let set = listeners.get(season);
      if (!set) {
        set = new Set();
        listeners.set(season, set);
      }
      set.add(cb);

      // Deferred so React never receives synchronous setState inside an effect body.
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) cb(readLocal(season));
      });

      return () => {
        cancelled = true;
        listeners.get(season)?.delete(cb);
      };
    },
    async save(season, matchId, state) {
      const next = { ...readLocal(season), [matchId]: state };
      writeLocal(season, next);
      notify(season, next);
    },
    reset(season) {
      writeLocal(season, {});
      notify(season, {});
    },
  };
}

/** In local mode there is no remote auth; everyone is treated as an organizer. */
export function createLocalAuth(): AuthAdapter {
  return {
    mode: "local",
    subscribe(cb) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) cb({ email: null });
      });
      return () => {
        cancelled = true;
      };
    },
    async signIn() {},
    async signOut() {},
  };
}
