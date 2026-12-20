import { isFirebaseConfigured } from "../firebase";
import { createFirebaseAuth, createFirebaseRepository } from "./firebase";
import { createLocalAuth, createLocalRepository } from "./local";
import { createSupabaseAuth, createSupabaseRepository, isSupabaseConfigured } from "./supabase";
import type { AuthAdapter, BackendMode, TournamentRepository } from "./types";

/**
 * Pure backend selector: reads NEXT_PUBLIC_BACKEND (`local` default | `firebase` | `supabase`)
 * and falls back safely to `local` when the requested backend has no credentials configured.
 */
export function resolveBackendMode(
  raw: string | undefined,
  configured: { firebase: boolean; supabase: boolean },
): BackendMode {
  const value = raw?.trim().toLowerCase();
  if (value === "firebase" && configured.firebase) return "firebase";
  if (value === "supabase" && configured.supabase) return "supabase";
  return "local";
}

export const BACKEND_MODE: BackendMode = resolveBackendMode(process.env.NEXT_PUBLIC_BACKEND, {
  firebase: isFirebaseConfigured,
  supabase: isSupabaseConfigured,
});

export function createRepository(mode: BackendMode = BACKEND_MODE): TournamentRepository {
  if (mode === "firebase") return createFirebaseRepository();
  if (mode === "supabase") return createSupabaseRepository();
  return createLocalRepository();
}

export function createAuth(mode: BackendMode = BACKEND_MODE): AuthAdapter {
  if (mode === "firebase") return createFirebaseAuth();
  if (mode === "supabase") return createSupabaseAuth();
  return createLocalAuth();
}

export { normalize, toSupabaseRow, type SupabaseMatchRow } from "./normalize";
export type { AuthAdapter, AuthUser, BackendMode, MatchesMap, TournamentRepository } from "./types";
