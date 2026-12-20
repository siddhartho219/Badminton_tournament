"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useState } from "react";
import { AdminGate } from "@/components/AdminGate";
import { Scoreboard } from "@/components/Scoreboard";
import { bn, teamName } from "@/lib/format";
import { isValidFinalScore } from "@/lib/rules";
import { TEAMS } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import { emptyState, type Side } from "@/lib/types";

function Scorer({ id }: { id: string }) {
  const { t, save } = useTournament();
  const v = t.byId[id];
  const [ma, setMa] = useState("");
  const [mb, setMb] = useState("");
  const [err, setErr] = useState<string | null>(null);
  if (!v) notFound();

  const st = v.state;
  const nameOf = (s: Side) => (s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB));
  const run = (next: typeof st) => save(id, next).catch((e) => setErr(String(e?.message ?? e)));

  const rally = (s: Side) => run({ ...st, started: true, events: st.events + s });
  const undo = () => run({ ...st, events: st.events.slice(0, -1) });
  const live = v.status === "live";
  const done = v.status === "done";
  const idle = v.status === "scheduled";

  const saveManual = () => {
    const a = Number(ma);
    const b = Number(mb);
    if (!isValidFinalScore(a, b)) {
      setErr("স্কোর ঠিক নয়: একজনের ১৫, অন্যজনের ০ থেকে ১৩ হতে হবে।");
      return;
    }
    setErr(null);
    run({ ...st, started: true, manual: { a, b } });
  };

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-muted">
        ← সব ম্যাচ
      </Link>
      <h1 className="text-2xl font-extrabold">
        ম্যাচ {bn(v.def.no)}: {nameOf("a")} <span className="text-muted">বনাম</span> {nameOf("b")}
      </h1>

      {v.def.stage !== "group" && (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <p className="mb-2 text-sm text-muted">জুটি ঠিক করুন (খালি রাখলে গ্রুপ ফল থেকে নিজে বসবে; প্লে-অফের পরে এখানে হাতে বসান)</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["a", "b"] as Side[]).map((s) => (
              <select
                key={s}
                className="rounded-xl border border-line bg-surface-2 px-3 py-2"
                value={(s === "a" ? st.teamA : st.teamB) ?? ""}
                onChange={(e) => run({ ...st, [s === "a" ? "teamA" : "teamB"]: e.target.value || null })}
              >
                <option value="">অটো · {v[s === "a" ? "placeholderA" : "placeholderB"]}</option>
                {TEAMS.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.bn}
                  </option>
                ))}
              </select>
            ))}
          </div>
        </section>
      )}

      {!v.canScore ? (
        <p className="rounded-2xl border border-line bg-surface p-6 text-muted">দুই জুটি ঠিক না হওয়া পর্যন্ত স্কোর দেওয়া যাবে না।</p>
      ) : (
        <>
          <Scoreboard v={v} compact />

          {idle && (
            <section className="rounded-2xl border border-line bg-surface p-5">
              <p className="mb-3 font-semibold">প্রথম সার্ভ কে করবে?</p>
              <div className="grid grid-cols-2 gap-3">
                {(["a", "b"] as Side[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => run({ ...st, firstServer: s })}
                    className={`rounded-xl border px-3 py-3 ${st.firstServer === s ? "border-volt bg-volt/10" : "border-line"}`}
                  >
                    {nameOf(s)}
                  </button>
                ))}
              </div>
              <button onClick={() => run({ ...st, started: true })} className="mt-4 w-full rounded-full bg-volt py-3 text-lg font-bold text-bg">
                ম্যাচ শুরু
              </button>
            </section>
          )}

          {live && !st.manual && (
            <section className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {(["a", "b"] as Side[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => rally(s)}
                    className="rounded-3xl bg-volt px-3 py-8 text-center text-bg active:scale-[0.98]"
                  >
                    <span className="block text-sm font-semibold">{nameOf(s)}</span>
                    <span className="num block text-6xl">+1</span>
                  </button>
                ))}
              </div>
              <button onClick={undo} disabled={!st.events} className="w-full rounded-full border border-line py-3 disabled:opacity-40">
                ↶ শেষ পয়েন্ট বাতিল
              </button>
            </section>
          )}

          {done && (
            <section className="rounded-2xl border border-volt/50 bg-volt/10 p-5">
              <p className="font-bold">ম্যাচ শেষ: বিজয়ী {v.winnerTeam?.bn}</p>
              <p className="mb-3 text-sm text-muted">ভুল হলে শেষ পয়েন্ট বাতিল করে আবার খেলা চালু করুন।</p>
              {st.manual ? (
                <button onClick={() => run({ ...st, manual: null })} className="rounded-full border border-line px-5 py-2">
                  হাতে লেখা স্কোর মুছুন
                </button>
              ) : (
                <button onClick={undo} className="rounded-full border border-line px-5 py-2">
                  ↶ শেষ পয়েন্ট বাতিল
                </button>
              )}
            </section>
          )}

          {!done && (
            <details className="rounded-2xl border border-line bg-surface p-4">
              <summary className="cursor-pointer font-semibold">শুধু চূড়ান্ত স্কোর লিখবেন?</summary>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  inputMode="numeric"
                  value={ma}
                  onChange={(e) => setMa(e.target.value)}
                  placeholder={nameOf("a")}
                  className="w-32 rounded-xl border border-line bg-surface-2 px-3 py-2"
                />
                <span>–</span>
                <input
                  inputMode="numeric"
                  value={mb}
                  onChange={(e) => setMb(e.target.value)}
                  placeholder={nameOf("b")}
                  className="w-32 rounded-xl border border-line bg-surface-2 px-3 py-2"
                />
                <button onClick={saveManual} className="rounded-full bg-white/10 px-5 py-2">
                  সেভ
                </button>
              </div>
            </details>
          )}

          {(live || done) && (
            <button
              onClick={() => confirm("এই ম্যাচের সব স্কোর মুছে ফেলবেন?") && run({ ...emptyState(), teamA: st.teamA, teamB: st.teamB })}
              className="text-sm text-ember"
            >
              ম্যাচ রিসেট
            </button>
          )}
        </>
      )}

      {err && <p className="rounded-xl border border-ember/50 bg-ember/10 px-4 py-3 text-sm">{err}</p>}
    </div>
  );
}

export default function AdminMatchPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <AdminGate>
      <Scorer id={id} />
    </AdminGate>
  );
}
