import Link from "next/link";
import { bn, teamName, timeBn } from "@/lib/format";
import type { MatchView } from "@/lib/tournament";

const STAGE = { group: "", sf: "সেমিফাইনাল", final: "ফাইনাল" } as const;

export function MatchRow({ v, href }: { v: MatchView; href?: string }) {
  const a = teamName(v.teamA, v.placeholderA);
  const b = teamName(v.teamB, v.placeholderB);
  const tag = v.def.stage === "group" ? `গ্রুপ ${v.def.group}` : STAGE[v.def.stage];

  return (
    <Link
      href={href ?? `/match/${v.def.id}`}
      className="grid grid-cols-[3rem_1fr_auto] items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition hover:bg-surface-2"
    >
      <div className="text-center">
        <div className="text-xs text-muted">ম্যাচ</div>
        <div className="text-lg font-bold leading-none">{bn(v.def.no)}</div>
      </div>
      <div className="min-w-0">
        <div className="mb-0.5 text-xs text-muted">{tag}</div>
        <div className="flex flex-wrap items-center gap-x-2 text-[0.95rem] leading-snug">
          <span className={v.winner === "a" ? "font-bold text-volt" : v.teamA ? "" : "text-muted"}>{a}</span>
          <span className="text-xs text-muted">বনাম</span>
          <span className={v.winner === "b" ? "font-bold text-volt" : v.teamB ? "" : "text-muted"}>{b}</span>
        </div>
      </div>
      <div className="text-right">
        {v.status === "scheduled" ? (
          <span className="text-sm text-muted">{timeBn(v.startsAt)}</span>
        ) : (
          <div className="flex flex-col items-end">
            <span className="num text-2xl">
              {v.score.a}–{v.score.b}
            </span>
            {v.status === "live" ? (
              <span className="rounded-full bg-volt px-2 text-[0.7rem] font-bold text-bg">লাইভ</span>
            ) : (
              <span className="text-[0.7rem] text-muted">শেষ</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
