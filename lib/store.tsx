"use client";

import { MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { SEASON } from "./config";
import { BACKEND_MODE, createRepository, type BackendMode, type MatchesMap } from "./data";
import { buildTournament, type Tournament } from "./tournament";
import type { MatchState } from "./types";

interface Ctx {
  t: Tournament;
  ready: boolean;
  error: string | null;
  mode: BackendMode;
  save: (matchId: string, next: MatchState) => Promise<void>;
  resetLocal: () => void;
}

const TournamentContext = createContext<Ctx | null>(null);

export function TournamentProvider({ children }: { children: ReactNode }) {
  const repo = useMemo(() => createRepository(BACKEND_MODE), []);
  const [states, setStates] = useState<MatchesMap>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return repo.subscribe(
      SEASON,
      (next) => {
        setStates(next);
        setError(null);
        setReady(true);
      },
      (err) => {
        setError(err.message);
        setReady(true);
      },
    );
  }, [repo]);

  const save = useCallback((matchId: string, next: MatchState) => repo.save(SEASON, matchId, next), [repo]);

  const resetLocal = useCallback(() => {
    repo.reset?.(SEASON);
  }, [repo]);

  const t = useMemo(() => buildTournament(states), [states]);

  const value = useMemo<Ctx>(
    () => ({ t, ready, error, mode: repo.mode, save, resetLocal }),
    [t, ready, error, repo.mode, save, resetLocal],
  );

  return (
    <TournamentContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </TournamentContext.Provider>
  );
}

export function useTournament(): Ctx {
  const ctx = useContext(TournamentContext);
  if (!ctx) throw new Error("useTournament must be used inside <TournamentProvider>");
  return ctx;
}
