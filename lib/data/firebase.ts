import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut as fbSignOut } from "firebase/auth";
import { collection, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebase } from "../firebase";
import { normalize } from "./normalize";
import type { AuthAdapter, MatchesMap, TournamentRepository } from "./types";

/** Cloud Firestore repository backed by `seasons/{season}/matches/{matchId}`. */
export function createFirebaseRepository(): TournamentRepository {
  return {
    mode: "firebase",
    subscribe(season, cb, onError) {
      const fb = getFirebase();
      if (!fb) return () => {};
      return onSnapshot(
        collection(fb.db, "seasons", season, "matches"),
        (snap) => {
          const next: MatchesMap = {};
          snap.forEach((d) => {
            next[d.id] = normalize(d.data());
          });
          cb(next);
        },
        (err) => {
          onError?.(err);
        },
      );
    },
    async save(season, matchId, state) {
      const fb = getFirebase();
      if (!fb) throw new Error("Firebase is not configured");
      await setDoc(doc(fb.db, "seasons", season, "matches", matchId), {
        ...state,
        updatedAt: serverTimestamp(),
      });
    },
  };
}

/** Firebase Google Sign-In adapter. Real authorization lives in `firestore.rules`. */
export function createFirebaseAuth(): AuthAdapter {
  return {
    mode: "firebase",
    subscribe(cb) {
      const fb = getFirebase();
      if (!fb) return () => {};
      return onAuthStateChanged(getAuth(fb.app), (user) => {
        cb(user ? { email: user.email?.toLowerCase() ?? null } : null);
      });
    },
    async signIn() {
      const fb = getFirebase();
      if (!fb) throw new Error("Firebase is not configured");
      await signInWithPopup(getAuth(fb.app), new GoogleAuthProvider());
    },
    async signOut() {
      const fb = getFirebase();
      if (!fb) return;
      await fbSignOut(getAuth(fb.app));
    },
  };
}
