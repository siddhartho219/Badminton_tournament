"use client";

import type { ReactNode } from "react";
import { useOrganizer } from "@/lib/auth";
import { useTournament } from "@/lib/store";

export function AdminGate({ children }: { children: ReactNode }) {
  const o = useOrganizer();
  const { mode, ready } = useTournament();

  if (o.loading || !ready) return <p className="text-muted">লোড হচ্ছে…</p>;

  if (!o.allowed) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface p-6 text-center">
        <h1 className="mb-2 text-xl font-bold">অর্গানাইজার লগইন</h1>
        <p className="mb-4 text-sm text-muted">
          {o.email
            ? `${o.email} এই ইমেইলের স্কোর আপডেটের অনুমতি নেই।`
            : "স্কোর আপডেট করতে শুধু অর্গানাইজার ঢুকতে পারবেন।"}
        </p>
        <div className="flex justify-center gap-2">
          <button onClick={o.signIn} className="rounded-full bg-volt px-5 py-2 font-bold text-bg">
            Google দিয়ে লগইন
          </button>
          {o.email && (
            <button onClick={o.signOut} className="rounded-full border border-line px-5 py-2">
              লগআউট
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {mode === "local" && (
        <p className="mb-6 rounded-2xl border border-ember/40 bg-ember/10 px-4 py-3 text-sm">
          <b>লোকাল মোড:</b> Firebase সেট করা নেই, তাই স্কোর শুধু এই ব্রাউজারে সেভ হচ্ছে। অন্য কেউ দেখতে পাবে না।
        </p>
      )}
      {children}
    </>
  );
}
