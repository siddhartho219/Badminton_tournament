"use client";

import { useEffect, useMemo, useState } from "react";
import { ORGANIZER_EMAILS } from "./config";
import { BACKEND_MODE, createAuth, type AuthUser } from "./data";

export interface Organizer {
  loading: boolean;
  allowed: boolean;
  email: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

/**
 * Local mode (`NEXT_PUBLIC_BACKEND=local`, default): everyone is the organizer; data stays in the browser.
 * Firebase / Supabase mode: Google sign-in; REAL protection is firestore.rules or Postgres RLS, not this hook.
 */
export function useOrganizer(): Organizer {
  const auth = useMemo(() => createAuth(BACKEND_MODE), []);
  const isLocal = auth.mode === "local";
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(!isLocal);

  useEffect(() => {
    if (isLocal) return;
    return auth.subscribe((u) => {
      setUser(u);
      setLoading(false);
    });
  }, [auth, isLocal]);

  if (isLocal) {
    return { loading: false, allowed: true, email: null, signIn: async () => {}, signOut: async () => {} };
  }

  const email = user?.email?.toLowerCase() ?? null;
  return {
    loading,
    allowed: !!email && ORGANIZER_EMAILS.includes(email),
    email,
    signIn: () => auth.signIn(),
    signOut: () => auth.signOut(),
  };
}
