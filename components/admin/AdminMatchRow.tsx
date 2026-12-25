"use client";

import Link from "next/link";
import { Badge } from "@/components/ui";
import { TBD_DAY } from "@/lib/config";
import { dayInfo } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { MatchView } from "@/lib/tournament";

export interface AdminMatchRowProps {
  v: MatchView;
}

/**
 * High-contrast match row built specifically for the /admin Match Control Center.
 * Shows live status, postponed/rescheduled badges, score/time, knockout readiness, and action cue.
 */
export function AdminMatchRow({ v }: AdminMatchRowProps) {
  const { tr, digits, formatDate, formatTime, dayName, teamText } = useI18n();
  const nameA = teamText(v.teamA, v.placeholderA, v.def, "a");
  const nameB = teamText(v.teamB, v.placeholderB, v.def, "b");
  const isLive = v.status === "live";
  const isDone = v.status === "done";
  const isTbd = v.startsAt === null;
  const day = dayInfo(v.effectiveDay);
  const origIsTbd = v.def.day === TBD_DAY || v.originalStartsAt === null;
  const origLabel = origIsTbd
    ? tr.status.tbdFull
    : v.effectiveDay !== v.def.day
      ? `${dayName(v.def.day)} ${formatDate(v.def.day)} · ${formatTime(v.originalStartsAt!)}`
      : `${dayName(v.def.day)} · ${formatTime(v.originalStartsAt!)}`;

  const stageLabel =
    v.def.stage === "group" && v.def.group
      ? `${tr.hero.group} ${v.def.group}`
      : v.def.stage === "sf"
        ? tr.hero.sf
        : tr.hero.final;

  const stripeColor = isLive
    ? "var(--color-volt)"
    : v.isPostponed
      ? "var(--color-ember)"
      : day?.accent ?? "var(--color-volt)";

  const rowTone = isLive
    ? "card-specular card-specular-live bg-volt-soft/45 hover:bg-volt-soft/65"
    : v.isPostponed
      ? "card-specular card-specular-ember bg-ember-soft/30 hover:bg-ember-soft/45"
      : isDone
        ? "card-specular card-specular-muted bg-surface/80 hover:border-line-strong hover:bg-surface-2"
        : "card-specular bg-surface hover:border-line-strong hover:bg-surface-2";

  const actionLabel = isLive
    ? tr.admin.rowActionLive
    : isDone
      ? tr.admin.rowActionDone
      : v.canScore
        ? tr.admin.rowActionStart
        : tr.admin.rowActionSetup;

  return (
    <Link
      href={`/admin/match/${v.def.id}`}
      className={`group relative grid min-h-[78px] grid-cols-[2.8rem_1fr_auto] items-center gap-3 overflow-hidden rounded-2xl border px-3.5 py-3 transition active:scale-[0.99] sm:grid-cols-[3.4rem_1fr_auto] sm:gap-4 sm:px-4 ${rowTone}`}
    >
      <span
        aria-hidden
        className={`absolute inset-y-3 left-0 w-[3px] rounded-full transition ${
          isLive ? "opacity-100" : isDone ? "opacity-45 group-hover:opacity-80" : "opacity-80 group-hover:opacity-100"
        }`}
        style={{ background: stripeColor }}
      />

      {/* Match number */}
      <div className="border-r border-line pr-2.5 text-center">
        <div className="text-[11px] font-medium leading-[1.3] text-muted">{tr.hero.match}</div>
        <div className="mt-0.5 text-base font-bold leading-[1.2] tabular-nums sm:text-lg">
          {digits(v.def.no)}
        </div>
      </div>

      {/* Stage + Teams */}
      <div className="min-w-0">
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <Badge variant={v.def.stage === "group" ? "group" : "neutral"}>{stageLabel}</Badge>
          {isLive && (
            <Badge variant="status" status="live">
              <span aria-hidden className="inline-block size-1.5 rounded-full bg-bg" />
              {tr.status.live}
            </Badge>
          )}
          {v.isPostponed && (
            <Badge variant="status" status="tie">
              {tr.status.postponed}
            </Badge>
          )}
          {!v.isPostponed && v.hasScheduleOverride && !isDone && (
            <Badge variant="neutral" className="border-volt-line/40 bg-volt-soft text-volt">
              {tr.admin.rowRescheduled}
            </Badge>
          )}
          {!v.canScore && !isDone && (
            <Badge variant="neutral" className="border-ember-line/50 bg-ember-soft text-ember">
              {tr.admin.rowTeamsPending}
            </Badge>
          )}
          {isDone && (
            <span className="text-[11px] font-semibold text-muted">{tr.admin.kpiDone}</span>
          )}
          {!isDone && v.state.events.length > 0 && (
            <span className="text-[11px] text-muted tabular-nums">
              {tr.admin.rowRallies(v.state.events.length)}
            </span>
          )}
        </div>

        <div className="text-[0.92rem] leading-[1.45] sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-2 sm:text-[0.98rem]">
          <span
            className={`block sm:inline ${
              v.winner === "a" ? "font-bold text-volt" : v.teamA ? "font-semibold text-fg" : "text-muted"
            }`}
          >
            {nameA}
          </span>
          <span className="inline-flex items-baseline gap-1.5 sm:gap-2">
            <span className="shrink-0 text-[11px] font-medium text-muted">{tr.hero.vs}</span>
            <span
              className={
                v.winner === "b" ? "font-bold text-volt" : v.teamB ? "font-semibold text-fg" : "text-muted"
              }
            >
              {nameB}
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

      {/* Right score/time + explicit action pill */}
      <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
        {v.status === "scheduled" ? (
          isTbd ? (
            <span className="rounded-full border border-volt-line/35 bg-volt-soft px-2 py-0.5 text-[11px] font-bold text-volt">
              {tr.status.tbd}
            </span>
          ) : (
            <span
              className={`whitespace-nowrap text-xs font-semibold tabular-nums sm:text-sm ${
                v.hasTimeOrDateOverride ? "text-fg" : "text-muted"
              }`}
            >
              {formatTime(v.startsAt!)}
            </span>
          )
        ) : (
          <span className={`num text-2xl sm:text-[1.7rem] ${isLive ? "text-volt" : "text-fg"}`}>
            {v.score.a}–{v.score.b}
          </span>
        )}
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold leading-[1.4] transition ${
            isLive
              ? "bg-volt text-bg"
              : "border border-line bg-surface-2 text-muted group-hover:border-volt-line/50 group-hover:text-volt"
          }`}
        >
          <span>{actionLabel}</span>
          <span aria-hidden>→</span>
        </span>
      </div>
    </Link>
  );
}
