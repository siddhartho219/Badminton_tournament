"use client";

import Link from "next/link";
import { Badge } from "@/components/ui";
import { TBD_DAY } from "@/lib/config";
import { dayInfo } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { MatchView } from "@/lib/tournament";

export function MatchRow({ v, href }: { v: MatchView; href?: string }) {
  const { tr, digits, formatDate, formatTime, dayName, teamText } = useI18n();
  const a = teamText(v.teamA, v.placeholderA, v.def, "a");
  const b = teamText(v.teamB, v.placeholderB, v.def, "b");
  const tag =
    v.def.stage === "group"
      ? `${tr.hero.group} ${v.def.group}`
      : v.def.stage === "sf"
        ? tr.hero.sf
        : tr.hero.final;
  const day = dayInfo(v.effectiveDay);
  const origIsTbd = v.def.day === TBD_DAY || v.originalStartsAt === null;
  const origLabel = origIsTbd
    ? tr.status.tbdFull
    : v.effectiveDay !== v.def.day
      ? `${dayName(v.def.day)} ${formatDate(v.def.day)} · ${formatTime(v.originalStartsAt!)}`
      : `${dayName(v.def.day)} · ${formatTime(v.originalStartsAt!)}`;

  return (
    <Link
      href={href ?? `/match/${v.def.id}`}
      className="group relative grid min-h-[70px] grid-cols-[2.9rem_1fr_auto] items-center gap-2.5 overflow-hidden rounded-2xl border border-line bg-surface px-3 py-3 transition hover:border-line-strong hover:bg-surface-2 sm:grid-cols-[3.5rem_1fr_auto] sm:gap-3 sm:px-4"
    >
      <span
        aria-hidden
        className="absolute inset-y-3 left-0 w-0.5 rounded-full opacity-75 transition group-hover:opacity-100"
        style={{ background: day?.accent ?? (v.startsAt === null ? "var(--color-volt)" : "var(--color-line-strong)") }}
      />
      <div className="border-r border-line pr-2 text-center">
        <div className="text-[11px] leading-[1.2] text-muted sm:text-xs">{tr.hero.match}</div>
        <div className="mt-0.5 tabular-nums text-base font-bold leading-[1.15] sm:text-lg">
          {digits(v.def.no)}
        </div>
      </div>
      <div className="min-w-0">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <Badge variant={v.def.stage === "group" ? "group" : "neutral"}>{tag}</Badge>
          {v.isPostponed && (
            <Badge variant="status" status="tie">
              {tr.status.postponed}
            </Badge>
          )}
        </div>
        {/* Stack cleanly on mobile so "বনাম" / "vs" is never orphaned on its own line */}
        <div className="text-[0.9rem] leading-[1.35] sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-2 sm:text-[0.95rem]">
          <span
            className={`block sm:inline ${
              v.winner === "a" ? "font-bold text-volt" : v.teamA ? "font-medium" : "text-muted"
            }`}
          >
            {a}
          </span>
          <span className="inline-flex items-baseline gap-1.5 sm:gap-2">
            <span className="shrink-0 text-[11px] font-medium text-muted sm:text-xs">
              {tr.hero.vs}
            </span>
            <span
              className={
                v.winner === "b" ? "font-bold text-volt" : v.teamB ? "font-medium" : "text-muted"
              }
            >
              {b}
            </span>
          </span>
        </div>

        {(v.hasTimeOrDateOverride || v.startedAt !== null) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] leading-[1.35] text-muted">
            {v.hasTimeOrDateOverride && (
              <span className="min-w-0">
                {v.status !== "scheduled" && v.startsAt !== null && (
                  <span className="mr-1.5 font-semibold text-fg/85 tabular-nums">
                    {formatTime(v.startsAt)}
                  </span>
                )}
                {tr.matchMeta.originally}{" "}
                <span className="line-through opacity-80 tabular-nums">{origLabel}</span>
              </span>
            )}
            {v.startedAt !== null && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-fg/80">
                {tr.matchMeta.startedAt} {formatTime(v.startedAt)}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="shrink-0 text-right">
        {v.status === "scheduled" ? (
          v.startsAt !== null ? (
            <span
              className={`whitespace-nowrap text-xs tabular-nums sm:text-sm ${
                v.hasTimeOrDateOverride ? "font-bold text-fg" : "font-medium text-muted"
              }`}
            >
              {formatTime(v.startsAt)}
            </span>
          ) : (
            <Badge variant="neutral" className="border-volt-line/35 bg-volt-soft px-2 py-0.5 text-[11px] text-volt">
              {tr.status.tbd}
            </Badge>
          )
        ) : (
          <div className="flex flex-col items-end gap-1">
            <span className="num text-2xl">
              {v.score.a}–{v.score.b}
            </span>
            {v.status === "live" ? (
              <Badge variant="status" status="live">
                {tr.status.live}
              </Badge>
            ) : (
              <span className="text-xs text-muted">{tr.status.done}</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
