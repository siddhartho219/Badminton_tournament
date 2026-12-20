"use client";

import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { ORGANIZER_EMAILS } from "./config";
import { getFirebase, isFirebaseConfigured } from "./firebase";

export interface Organizer {
  loading: boolean;
  allowed: boolean;
  email: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

/**
 * Local mode (no Firebase configured): everyone is the organizer, data stays in the browser.
 * Firebase mode: Google sign-in; the REAL check is firestore.rules, this is just UX.
 */
export function useOrganizer(): Organizer {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const fb = getFirebase()!;
    return onAuthStateChanged(getAuth(fb.app), (u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  if (!isFirebaseConfigured) {
    return { loading: false, allowed: true, email: null, signIn: async () => {}, signOut: async () => {} };
  }

  const email = user?.email?.toLowerCase() ?? null;
  return {
    loading,
    allowed: !!email && ORGANIZER_EMAILS.includes(email),
    email,
    signIn: async () => {
      const fb = getFirebase()!;
      await signInWithPopup(getAuth(fb.app), new GoogleAuthProvider());
    },
    signOut: async () => {
      const fb = getFirebase()!;
      await fbSignOut(getAuth(fb.app));
    },
  };
}
