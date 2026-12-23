"use client";

import { getAuth } from "firebase/auth";
import { notFound, useParams } from "next/navigation";
import { useState } from "react";
import { AdminGate } from "@/components/AdminGate";
import { Scoreboard } from "@/components/Scoreboard";
import { Button, Card, PageHeader } from "@/components/ui";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";
import { bn, teamName } from "@/lib/format";
import { detectMilestone, type NotifyRequestBody } from "@/lib/push";
import { calloutOf, isValidFinalScore, replay } from "@/lib/rules";
import { TEAMS } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import { emptyState, type Side } from "@/lib/types";

async function firePushAlert(payload: NotifyRequestBody): Promise<void> {
  if (!isFirebaseConfigured) return;
  const fb = getFirebase();
  const user = fb ? getAuth(fb.app).currentUser : null;
  if (!user) return;
  const idToken = await user.getIdToken();
  await fetch("/api/notify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
    keepalive: true,
  });
}

function Scorer({ id }: { id: string }) {
  const { t, save } = useTournament();
  const v = t.byId[id];
  const [ma, setMa] = useState("");
  const [mb, setMb] = useState("");
  const [err, setErr] = useState<string | null>(null);
  if (!v) notFound();

  const st = v.state;
  const nameOf = (s: Side) => (s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB));
  const run = (next: typeof st) => {
    const milestone = detectMilestone(st, next);
    const nextGame = next.manual
      ? {
          a: next.manual.a,
          b: next.manual.b,
          winner: (next.manual.a > next.manual.b ? "a" : "b") as Side,
        }
      : replay(next.events);
    const callout = next.manual ? null : calloutOf(nextGame);

    return save(id, next)
      .then(() => {
        if (!milestone || !isFirebaseConfigured) return;
        const payload: NotifyRequestBody = {
          matchId: v.def.id,
          matchNo: v.def.no,
          milestone,
          teamABn: nameOf("a"),
          teamAEn: v.teamA?.en ?? v.placeholderA,
          teamBBn: nameOf("b"),
          teamBEn: v.teamB?.en ?? v.placeholderB,
          scoreA: nextGame.a,
          scoreB: nextGame.b,
          leaderSide: callout?.sides[0] ?? null,
          winnerSide: nextGame.winner,
        };
        // Fire-and-forget so slow/failing push never blocks live scoring.
        void firePushAlert(payload).catch(() => {});
      })
      .catch((e) => setErr(String(e?.message ?? e)));
  };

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
      <PageHeader
        backHref="/admin"
        backLabel="← সব ম্যাচ"
        eyebrow={`ম্যাচ ${bn(v.def.no)}`}
        title={
          <span>
            {nameOf("a")} <span className="text-muted">বনাম</span> {nameOf("b")}
          </span>
        }
      />

      {v.def.stage !== "group" && (
        <Card padding="sm" className="rounded-2xl">
          <p className="mb-3 text-sm text-muted">জুটি ঠিক করুন (খালি রাখলে গ্রুপ ফল থেকে নিজে বসবে; প্লে-অফের পরে এখানে হাতে বসান)</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["a", "b"] as Side[]).map((s) => (
              <select
                key={s}
                aria-label={s === "a" ? "প্রথম জুটি নির্বাচন" : "দ্বিতীয় জুটি নির্বাচন"}
                className="min-h-[44px] rounded-xl border border-line bg-surface-2 px-3 py-2"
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
        </Card>
      )}

      {!v.canScore ? (
        <Card padding="md" className="rounded-2xl text-muted">
          দুই জুটি ঠিক না হওয়া পর্যন্ত স্কোর দেওয়া যাবে না।
        </Card>
      ) : (
        <>
          <Scoreboard v={v} compact />

          {idle && (
            <Card padding="md" className="rounded-2xl">
              <p className="mb-3 font-semibold">প্রথম সার্ভ কে করবে?</p>
              <div className="grid grid-cols-2 gap-3">
                {(["a", "b"] as Side[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={st.firstServer === s}
                    onClick={() => run({ ...st, firstServer: s })}
                    className={`min-h-[48px] cursor-pointer rounded-xl border px-3 py-3 transition ${
                      st.firstServer === s
                        ? "border-volt-line bg-volt-soft font-semibold"
                        : "border-line hover:border-line-strong"
                    }`}
                  >
                    {nameOf(s)}
                  </button>
                ))}
              </div>
              <Button variant="primary" size="lg" fullWidth className="mt-4" onClick={() => run({ ...st, started: true })}>
                ম্যাচ শুরু
              </Button>
            </Card>
          )}

          {live && !st.manual && (
            <section className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {(["a", "b"] as Side[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`${nameOf(s)} +1 পয়েন্ট`}
                    onClick={() => rally(s)}
                    className="cursor-pointer rounded-3xl bg-volt px-3 py-8 text-center text-bg transition active:scale-[0.98]"
                  >
                    <span className="block text-sm font-semibold">{nameOf(s)}</span>
                    <span className="num block text-6xl">+1</span>
                  </button>
                ))}
              </div>
              <Button variant="outline" size="lg" fullWidth onClick={undo} disabled={!st.events}>
                ↶ শেষ পয়েন্ট বাতিল
              </Button>
            </section>
          )}

          {done && (
            <Card variant="volt" padding="md" className="rounded-2xl">
              <p className="font-bold">ম্যাচ শেষ: বিজয়ী {v.winnerTeam?.bn}</p>
              <p className="mb-3 text-sm text-muted">ভুল হলে শেষ পয়েন্ট বাতিল করে আবার খেলা চালু করুন।</p>
              {st.manual ? (
                <Button variant="outline" onClick={() => run({ ...st, manual: null })}>
                  হাতে লেখা স্কোর মুছুন
                </Button>
              ) : (
                <Button variant="outline" onClick={undo}>
                  ↶ শেষ পয়েন্ট বাতিল
                </Button>
              )}
            </Card>
          )}

          {!done && (
            <details className="rounded-2xl border border-line bg-surface p-4">
              <summary className="min-h-[44px] cursor-pointer content-center font-semibold">শুধু চূড়ান্ত স্কোর লিখবেন?</summary>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  inputMode="numeric"
                  aria-label={`${nameOf("a")} স্কোর`}
                  value={ma}
                  onChange={(e) => setMa(e.target.value)}
                  placeholder={nameOf("a")}
                  className="min-h-[44px] w-32 rounded-xl border border-line bg-surface-2 px-3 py-2"
                />
                <span>–</span>
                <input
                  inputMode="numeric"
                  aria-label={`${nameOf("b")} স্কোর`}
                  value={mb}
                  onChange={(e) => setMb(e.target.value)}
                  placeholder={nameOf("b")}
                  className="min-h-[44px] w-32 rounded-xl border border-line bg-surface-2 px-3 py-2"
                />
                <Button variant="secondary" onClick={saveManual}>
                  সেভ
                </Button>
              </div>
            </details>
          )}

          {(live || done) && (
            <Button
              variant="ghost"
              size="sm"
              className="text-ember hover:text-ember"
              onClick={() =>
                confirm("এই ম্যাচের সব স্কোর মুছে ফেলবেন?") && run({ ...emptyState(), teamA: st.teamA, teamB: st.teamB })
              }
            >
              ম্যাচ রিসেট
            </Button>
          )}
        </>
      )}

      {err && (
        <div role="alert">
          <Card variant="ember" padding="sm" className="rounded-xl text-sm">
            {err}
          </Card>
        </div>
      )}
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
