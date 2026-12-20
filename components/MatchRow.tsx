import Link from "next/link";
import { Badge } from "@/components/ui";
import { bn, dayInfo, teamName, timeBn } from "@/lib/format";
import type { MatchView } from "@/lib/tournament";

const STAGE = { group: "", sf: "সেমিফাইনাল", final: "ফাইনাল" } as const;

export function MatchRow({ v, href }: { v: MatchView; href?: string }) {
  const a = teamName(v.teamA, v.placeholderA);
  const b = teamName(v.teamB, v.placeholderB);
  const tag = v.def.stage === "group" ? `গ্রুপ ${v.def.group}` : STAGE[v.def.stage];
  const day = dayInfo(v.def.day);

  return (
    <Link
      href={href ?? `/match/${v.def.id}`}
      className="group relative grid min-h-[68px] grid-cols-[3.25rem_1fr_auto] items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface px-4 py-3 transition hover:border-line-strong hover:bg-surface-2"
    >
      <span
        aria-hidden
        className="absolute inset-y-3 left-0 w-0.5 rounded-full opacity-75 transition group-hover:opacity-100"
        style={{ background: day?.accent ?? "var(--color-line-strong)" }}
      />
      <div className="border-r border-line pr-2 text-center">
        <div className="text-xs text-muted">ম্যাচ</div>
        <div className="text-lg font-bold leading-none">{bn(v.def.no)}</div>
      </div>
      <div className="min-w-0">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <Badge variant={v.def.stage === "group" ? "group" : "neutral"}>{tag}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 text-[0.95rem] leading-snug">
          <span className={v.winner === "a" ? "font-bold text-volt" : v.teamA ? "font-medium" : "text-muted"}>{a}</span>
          <span className="text-xs text-muted">বনাম</span>
          <span className={v.winner === "b" ? "font-bold text-volt" : v.teamB ? "font-medium" : "text-muted"}>{b}</span>
        </div>
      </div>
      <div className="text-right">
        {v.status === "scheduled" ? (
          <span className="text-sm text-muted">{timeBn(v.startsAt)}</span>
        ) : (
          <div className="flex flex-col items-end gap-1">
            <span className="num text-2xl">
              {v.score.a}–{v.score.b}
            </span>
            {v.status === "live" ? (
              <Badge variant="status" status="live">
                লাইভ
              </Badge>
            ) : (
              <span className="text-xs text-muted">শেষ</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
