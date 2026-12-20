"use client";

import Link from "next/link";
import { AdminGate } from "@/components/AdminGate";
import { MatchRow } from "@/components/MatchRow";
import { DAYS } from "@/lib/config";
import { dateBn } from "@/lib/format";
import { useOrganizer } from "@/lib/auth";
import { useTournament } from "@/lib/store";

function Inner() {
  const { t, mode, resetLocal } = useTournament();
  const o = useOrganizer();
  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold">অ্যাডমিন: স্কোর আপডেট</h1>
        <div className="ml-auto flex items-center gap-2 text-sm">
          {o.email && <span className="text-muted">{o.email}</span>}
          {o.email && (
            <button onClick={o.signOut} className="rounded-full border border-line px-3 py-1">
              লগআউট
            </button>
          )}
          {mode === "local" && (
            <button
              onClick={() => confirm("এই ব্রাউজারের সব স্কোর মুছে যাবে। নিশ্চিত?") && resetLocal()}
              className="rounded-full border border-ember/50 px-3 py-1 text-ember"
            >
              লোকাল ডেটা মুছুন
            </button>
          )}
        </div>
      </header>

      {DAYS.map((d) => (
        <section key={d.date}>
          <h2 className="mb-3 text-xl font-bold">
            {d.bn} <span className="text-sm font-normal text-muted">{dateBn(d.date)}</span>
          </h2>
          <div className="space-y-2">
            {t.views
              .filter((v) => v.def.day === d.date)
              .map((v) => (
                <MatchRow key={v.def.id} v={v} href={`/admin/match/${v.def.id}`} />
              ))}
          </div>
        </section>
      ))}
      <Link href="/" className="text-sm text-muted">
        ← পাবলিক সাইট
      </Link>
    </div>
  );
}

export default function AdminPage() {
  return (
    <AdminGate>
      <Inner />
    </AdminGate>
  );
}
