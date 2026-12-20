"use client";

import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { DAYS } from "@/lib/config";
import { dateBn, bn } from "@/lib/format";
import { useTournament } from "@/lib/store";

export default function SchedulePage() {
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;

  return (
    <div className="space-y-12">
      <header>
        <p className="eyebrow text-volt">সূচি</p>
        <h1 className="text-4xl font-extrabold">ম্যাচ সূচি</h1>
        <p className="mt-2 text-muted">প্রতি ম্যাচ ৩০ মিনিট · দিনে ৪টি · প্রতিটি জুটি দিনে একটি করে খেলে।</p>
      </header>

      {DAYS.map((d) => {
        const matches = t.views.filter((v) => v.def.day === d.date);
        const done = matches.filter((v) => v.status === "done").length;
        return (
          <section key={d.date}>
            <Reveal className="mb-4 flex items-center gap-3">
              <span className="h-8 w-1.5 rounded-full" style={{ background: d.accent }} />
              <h2 className="text-2xl font-bold">{d.bn}</h2>
              <span className="text-muted">{dateBn(d.date)}</span>
              <span className="ml-auto text-sm text-muted">
                {bn(done)}/{bn(matches.length)} শেষ
              </span>
            </Reveal>
            <div className="space-y-2">
              {matches.map((v, i) => (
                <Reveal key={v.def.id} delay={i * 0.05}>
                  <MatchRow v={v} />
                </Reveal>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
