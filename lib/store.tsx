"use client";

import { collection, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { SEASON } from "./config";
import { getFirebase, isFirebaseConfigured } from "./firebase";
import { buildTournament, type Tournament } from "./tournament";
import { emptyState, type MatchState } from "./types";

const LOCAL_KEY = `ramkanai:${SEASON}`;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

function normalize(d: Record<string, unknown>): MatchState {
  const m = d.manual as { a?: unknown; b?: unknown } | null | undefined;
  return {
    ...emptyState(),
    started: d.started === true,
    events: typeof d.events === "string" ? d.events.replace(/[^ab]/g, "") : "",
    firstServer: d.firstServer === "b" ? "b" : "a",
    manual: m && typeof m.a === "number" && typeof m.b === "number" ? { a: m.a, b: m.b } : null,
    teamA: typeof d.teamA === "string" ? d.teamA : null,
    teamB: typeof d.teamB === "string" ? d.teamB : null,
    dateOverride: typeof d.dateOverride === "string" && DATE_RE.test(d.dateOverride) ? d.dateOverride : null,
    timeOverride: typeof d.timeOverride === "string" && TIME_RE.test(d.timeOverride) ? d.timeOverride : null,
    postponed: d.postponed === true,
    startedAt:
      typeof d.startedAt === "number" && Number.isFinite(d.startedAt) && d.startedAt > 0
        ? d.startedAt
        : null,
  };
}

interface Ctx {
  t: Tournament;
  ready: boolean;
  error: string | null;
  mode: "firebase" | "local";
  save: (matchId: string, next: MatchState) => Promise<void>;
  resetLocal: () => void;
}

const TournamentContext = createContext<Ctx | null>(null);

export function TournamentProvider({ children }: { children: ReactNode }) {
  const [states, setStates] = useState<Record<string, MatchState>>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // Deferred so we never call setState synchronously inside the effect body.
      let cancelled = false;
      queueMicrotask(() => {
        if (cancelled) return;
        try {
          const raw = localStorage.getItem(LOCAL_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as Record<string, Record<string, unknown>>;
            setStates(Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, normalize(v)])));
          }
        } catch {
          /* ignore corrupt local data */
        }
        setReady(true);
      });
      return () => {
        cancelled = true;
      };
    }
    const fb = getFirebase()!;
    return onSnapshot(
      collection(fb.db, "seasons", SEASON, "matches"),
      (snap) => {
        const next: Record<string, MatchState> = {};
        snap.forEach((d) => (next[d.id] = normalize(d.data())));
        setStates(next);
        setError(null);
        setReady(true);
      },
      (err) => {
        setError(err.message);
        setReady(true);
      },
    );
  }, []);

  // Local mode: persist after every change (only once the saved data has been loaded).
  useEffect(() => {
    if (isFirebaseConfigured || !ready) return;
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(states));
    } catch {
      /* storage full or blocked */
    }
  }, [states, ready]);

  const save = useCallback(async (matchId: string, next: MatchState) => {
    const clean: MatchState = {
      ...next,
      dateOverride: next.dateOverride ?? null,
      timeOverride: next.timeOverride ?? null,
      postponed: next.postponed === true,
      startedAt:
        typeof next.startedAt === "number" && Number.isFinite(next.startedAt) && next.startedAt > 0
          ? next.startedAt
          : null,
    };
    if (!isFirebaseConfigured) {
      setStates((prev) => ({ ...prev, [matchId]: clean }));
      return;
    }
    const fb = getFirebase()!;
    await setDoc(doc(fb.db, "seasons", SEASON, "matches", matchId), { ...clean, updatedAt: serverTimestamp() });
  }, []);

  const resetLocal = useCallback(() => setStates({}), []);

  const t = useMemo(() => buildTournament(states), [states]);

  const value = useMemo<Ctx>(
    () => ({ t, ready, error, mode: isFirebaseConfigured ? "firebase" : "local", save, resetLocal }),
    [t, ready, error, save, resetLocal],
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
