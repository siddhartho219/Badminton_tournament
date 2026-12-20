import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { normalize, toSupabaseRow } from "./normalize";
import type { AuthAdapter, MatchesMap, TournamentRepository } from "./types";

// Static references so Next.js can inline NEXT_PUBLIC_* at build time.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let cached: SupabaseClient | null = null;

/** Browser-only lazy Supabase client. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured || !SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (cached) return cached;
  cached = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return cached;
}

/** Supabase (Postgres + Realtime) repository backed by `public.matches`. */
export function createSupabaseRepository(): TournamentRepository {
  return {
    mode: "supabase",
    subscribe(season, cb, onError) {
      const client = getSupabase();
      if (!client) return () => {};

      const seasonNum = Number(season);
      let cancelled = false;
      const cache: MatchesMap = {};

      const loadInitial = async () => {
        const { data, error } = await client.from("matches").select("*").eq("season", seasonNum);
        if (cancelled) return;
        if (error) {
          onError?.(new Error(error.message));
          return;
        }
        for (const row of data ?? []) {
          const id = (row as { id?: unknown }).id;
          if (typeof id === "string") cache[id] = normalize(row);
        }
        cb({ ...cache });
      };

      void loadInitial();

      const channel = client
        .channel(`matches:${seasonNum}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "matches",
            filter: `season=eq.${seasonNum}`,
          },
          (payload) => {
            if (cancelled) return;
            if (payload.eventType === "DELETE") {
              const oldId = (payload.old as { id?: unknown } | null)?.id;
              if (typeof oldId === "string") delete cache[oldId];
            } else {
              const row = payload.new as Record<string, unknown>;
              if (typeof row.id === "string") cache[row.id] = normalize(row);
            }
            cb({ ...cache });
          },
        )
        .subscribe();

      return () => {
        cancelled = true;
        void client.removeChannel(channel);
      };
    },
    async save(season, matchId, state) {
      const client = getSupabase();
      if (!client) throw new Error("Supabase is not configured");
      const row = toSupabaseRow(season, matchId, state);
      const { error } = await client.from("matches").upsert(row, { onConflict: "season,id" });
      if (error) throw new Error(error.message);
    },
  };
}

/** Supabase Auth (Google OAuth) adapter. Real authorization lives in Postgres RLS policies. */
export function createSupabaseAuth(): AuthAdapter {
  return {
    mode: "supabase",
    subscribe(cb) {
      const client = getSupabase();
      if (!client) return () => {};
      let cancelled = false;

      void client.auth.getSession().then(({ data }) => {
        if (cancelled) return;
        const email = data.session?.user?.email?.toLowerCase() ?? null;
        cb(data.session?.user ? { email } : null);
      });

      const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
        if (cancelled) return;
        const email = session?.user?.email?.toLowerCase() ?? null;
        cb(session?.user ? { email } : null);
      });

      return () => {
        cancelled = true;
        sub.subscription.unsubscribe();
      };
    },
    async signIn() {
      const client = getSupabase();
      if (!client) throw new Error("Supabase is not configured");
      const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/admin` : undefined;
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: redirectTo ? { redirectTo } : undefined,
      });
      if (error) throw new Error(error.message);
    },
    async signOut() {
      const client = getSupabase();
      if (!client) return;
      await client.auth.signOut();
    },
  };
}
