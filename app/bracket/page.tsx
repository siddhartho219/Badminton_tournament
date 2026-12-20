"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, PageHeader } from "@/components/ui";
import { teamName } from "@/lib/format";
import { useTournament } from "@/lib/store";
import type { MatchView } from "@/lib/tournament";

function Slot({ v, title }: { v: MatchView; title: string }) {
  return (
    <Link href={`/match/${v.def.id}`} className="group block">
      <Card
        padding="sm"
        className="rounded-2xl transition group-hover:border-line-strong group-hover:bg-surface-2"
      >
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-line pb-2">
          <p className="text-xs font-semibold text-muted">{title}</p>
          {v.status === "live" && (
            <Badge variant="status" status="live">
              লাইভ
            </Badge>
          )}
        </div>
        {(["a", "b"] as const).map((s) => {
          const name = s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB);
          const known = s === "a" ? v.teamA : v.teamB;
          return (
            <div key={s} className="flex items-center justify-between gap-3 py-1.5">
              <span className={v.winner === s ? "font-bold text-volt" : known ? "font-medium" : "text-muted"}>{name}</span>
              {v.status !== "scheduled" && <span className="num text-xl">{v.score[s]}</span>}
            </div>
          );
        })}
      </Card>
    </Link>
  );
}

function Connector() {
  return (
    <div aria-hidden className="relative hidden w-16 shrink-0 md:block">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        {["M0 25 H50 V50 H100", "M0 75 H50 V50"].map((d) => (
          <motion.path
            key={d}
            d={d}
            stroke="var(--color-volt)"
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
    </div>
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
      <PageHeader
        eyebrow="নকআউট"
        title="সেমিফাইনাল ও ফাইনাল"
        description="গ্রুপ শেষ হলে জুটিগুলো নিজে থেকেই বসে যাবে।"
      />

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
            <Card variant={t.champion ? "volt" : "default"} padding="md" className="rounded-2xl text-center">
              <p className="eyebrow text-volt">চ্যাম্পিয়ন</p>
              <p className="mt-2 text-xl font-bold">{t.champion?.bn ?? "—"}</p>
            </Card>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
