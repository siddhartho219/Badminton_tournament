"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { Scoreboard } from "@/components/Scoreboard";
import { Countdown } from "@/components/Countdown";
import { bn, dateBn, dayInfo, timeBn } from "@/lib/format";
import { useTournament } from "@/lib/store";

const STAGE = { group: "গ্রুপ পর্ব", sf: "সেমিফাইনাল", final: "ফাইনাল" } as const;

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;
  const v = t.byId[id];
  if (!v) notFound();
  const day = dayInfo(v.def.day);

  return (
    <div className="space-y-6">
      <Link href="/schedule" className="text-sm text-muted hover:text-fg">
        ← সূচিতে ফিরুন
      </Link>
      <header>
        <p className="eyebrow text-volt">
          ম্যাচ {bn(v.def.no)} · {STAGE[v.def.stage]}
          {v.def.group ? ` · গ্রুপ ${v.def.group}` : ""}
        </p>
        <p className="text-muted">
          {day?.bn}, {dateBn(v.def.day)} · {timeBn(v.startsAt)}
        </p>
      </header>

      <div className="rounded-3xl border border-line bg-surface p-4 sm:p-8">
        <Scoreboard v={v} />
        <div className="mt-5 flex justify-center">
          {v.status === "scheduled" && <Countdown to={v.startsAt} />}
          {v.status === "live" && (
            <span className="pulse rounded-full bg-volt px-4 py-1 text-sm font-bold text-bg">লাইভ</span>
          )}
          {v.status === "done" && <span className="text-muted">ম্যাচ শেষ</span>}
        </div>
      </div>
    </div>
  );
}
