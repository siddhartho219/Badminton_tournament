"use client";

import { motion } from "motion/react";
import { Reveal } from "@/components/Reveal";
import { teamName } from "@/lib/format";
import { useTournament } from "@/lib/store";
import type { MatchView } from "@/lib/tournament";
import Link from "next/link";

function Slot({ v, title }: { v: MatchView; title: string }) {
  return (
    <Link href={`/match/${v.def.id}`} className="block rounded-2xl border border-line bg-surface p-4 transition hover:bg-surface-2">
      <p className="mb-2 text-xs text-muted">{title}</p>
      {(["a", "b"] as const).map((s) => {
        const name = s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB);
        const known = s === "a" ? v.teamA : v.teamB;
        return (
          <div key={s} className="flex items-center justify-between gap-3 py-1">
            <span className={v.winner === s ? "font-bold text-volt" : known ? "" : "text-muted"}>{name}</span>
            {v.status !== "scheduled" && <span className="num text-xl">{v.score[s]}</span>}
          </div>
        );
      })}
    </Link>
  );
}

function Connector() {
  return (
    <svg className="hidden h-full w-16 md:block" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
      {["M0 25 H50 V50 H100", "M0 75 H50 V50"].map((d) => (
        <motion.path
          key={d}
          d={d}
          stroke="#c8ff3a"
          strokeOpacity="0.7"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 1, ease: "easeInOut" }}
        />
      ))}
    </svg>
  );
}

export default function BracketPage() {
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;
  const sf1 = t.byId["M13"];
  const sf2 = t.byId["M14"];
  const fin = t.byId["M15"];

  return (
    <div className="space-y-10">
      <header>
        <p className="eyebrow text-volt">নকআউট</p>
        <h1 className="text-4xl font-extrabold">সেমিফাইনাল ও ফাইনাল</h1>
        <p className="mt-2 text-muted">গ্রুপ শেষ হলে জুটিগুলো নিজে থেকেই বসে যাবে।</p>
      </header>

      <Reveal>
        <div className="flex flex-col gap-4 md:flex-row md:items-stretch">
          <div className="flex flex-1 flex-col justify-around gap-4">
            <Slot v={sf1} title="সেমিফাইনাল ১" />
            <Slot v={sf2} title="সেমিফাইনাল ২" />
          </div>
          <Connector />
          <div className="flex flex-1 flex-col justify-center">
            <Slot v={fin} title="ফাইনাল" />
          </div>
          <div className="hidden w-10 md:block" />
          <div className="flex flex-1 flex-col justify-center">
            <div className={`rounded-2xl border p-6 text-center ${t.champion ? "border-volt bg-volt/10" : "border-line bg-surface"}`}>
              <p className="eyebrow text-volt">চ্যাম্পিয়ন</p>
              <p className="mt-2 text-xl font-bold">{t.champion?.bn ?? "—"}</p>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
