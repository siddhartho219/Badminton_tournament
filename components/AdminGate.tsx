"use client";

import type { ReactNode } from "react";
import { Button, Card } from "@/components/ui";
import { useOrganizer } from "@/lib/auth";
import { useTournament } from "@/lib/store";

export function AdminGate({ children }: { children: ReactNode }) {
  const o = useOrganizer();
  const { mode, ready } = useTournament();

  if (o.loading || !ready) {
    return (
      <div className="min-h-[65vh]">
        <p className="text-muted">লোড হচ্ছে…</p>
      </div>
    );
  }

  if (!o.allowed) {
    return (
      <Card padding="lg" className="mx-auto max-w-md text-center">
        <h1 className="mb-2 text-xl font-bold">অর্গানাইজার লগইন</h1>
        <p className="mb-5 text-sm text-muted">
          {o.email
            ? `${o.email} এই ইমেইলের স্কোর আপডেটের অনুমতি নেই।`
            : "স্কোর আপডেট করতে শুধু অর্গানাইজার ঢুকতে পারবেন।"}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={o.signIn}>
            Google দিয়ে লগইন
          </Button>
          {o.email && (
            <Button variant="outline" onClick={o.signOut}>
              লগআউট
            </Button>
          )}
        </div>
      </Card>
    );
  }

  return (
    <>
      {mode === "local" && (
        <Card variant="ember" padding="sm" className="mb-6 rounded-2xl text-sm">
          <b>লোকাল মোড:</b> Firebase সেট করা নেই, তাই স্কোর শুধু এই ব্রাউজারে সেভ হচ্ছে। অন্য কেউ দেখতে পাবে না।
        </Card>
      )}
      {children}
    </>
  );
}
