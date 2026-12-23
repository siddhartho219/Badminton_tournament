"use client";

import Link from "next/link";
import { CopyScoreButton } from "@/components/CopyScoreButton";
import { Countdown } from "@/components/Countdown";
import { Scoreboard } from "@/components/Scoreboard";
import { Badge, Card } from "@/components/ui";
import { TBD_DAY } from "@/lib/config";
import { dayInfo } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { MatchView } from "@/lib/tournament";

export interface HeroMatchCardProps {
  match: MatchView;
  isLive: boolean;
}

/**
 * High-contrast broadcast card for the home hero's live or next upcoming match.
 * Day accent drives the top hairline and date badge; tap target covers the card when live.
 */
export function HeroMatchCard({ match, isLive }: HeroMatchCardProps) {
  const { tr, digits, formatDate, formatTime, dayName, teamText } = useI18n();
  const day = dayInfo(match.effectiveDay);
  const accent = day?.accent ?? "var(--color-volt)";
  const isDone = !isLive && match.status === "done";
  const cardTone = isLive
    ? "card-specular card-specular-live bg-surface-2/60 backdrop-blur-md"
    : isDone
      ? "card-specular card-specular-muted bg-surface/40 backdrop-blur-sm"
      : "card-specular border-white/10 bg-surface/40 backdrop-blur-sm";
  const stageText =
    match.def.stage === "group" && match.def.group
      ? `${tr.hero.match} ${digits(match.def.no)} · ${tr.hero.group} ${match.def.group}`
      : `${tr.hero.match} ${digits(match.def.no)} · ${match.def.stage === "sf" ? tr.hero.sf : tr.hero.final}`;

  return (
    <div className="relative" data-snow-surface>
      {/* Subtle radial arena spotlight behind the hero match card */}
      <div
        aria-hidden
        className={`pointer-events-none absolute -inset-x-4 -top-10 -bottom-6 -z-10 rounded-[2.5rem] sm:-inset-x-10 ${
          isLive ? "hero-spotlight-live" : "hero-spotlight"
        }`}
      />

      {/* Soft ambient ground glow beneath the hero match card */}
      <div
        aria-hidden
        className="card-ground-glow pointer-events-none absolute inset-x-6 -bottom-7 -z-10 h-14 rounded-full blur-xl sm:inset-x-12"
      />

      <Card padding="none" className={`card-rim relative overflow-hidden ${cardTone}`}>
        {/* Day-accent top hairline */}
        <div aria-hidden className="h-[3px] w-full" style={{ background: accent }} />

        <div className="p-4 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 border-b border-line pb-4 sm:mb-6">
            <div className="flex flex-wrap items-center gap-2.5">
              {isLive ? (
                <Badge variant="status" status="live" className="px-3 py-1">
                  {tr.status.liveNow}
                </Badge>
              ) : (
                <p className="eyebrow text-volt">{tr.status.upcoming}</p>
              )}
              <span className="text-xs leading-[1.4] text-muted">{stageText}</span>
            </div>
            {match.effectiveDay !== TBD_DAY ? (
              <Badge variant="day" accent={accent}>
                {dayName(match.effectiveDay)} · {formatDate(match.effectiveDay)}
              </Badge>
            ) : (
              <Badge variant="neutral" className="border-volt-line/45 bg-volt-soft text-volt">
                {tr.status.tbdFull}
              </Badge>
            )}
          </div>

          {isLive ? (
            <div>
              <Link href={`/match/${match.def.id}`} className="group block rounded-2xl transition">
                <Scoreboard v={match} />
                <div className="mt-5 flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-volt-line bg-volt-soft px-4 text-sm font-bold text-volt transition group-hover:bg-volt/20">
                  <span>{tr.hero.viewLive}</span>
                  <span aria-hidden className="transition group-hover:translate-x-1">→</span>
                </div>
              </Link>
              <div className="mt-3 flex justify-center">
                <CopyScoreButton match={match} />
              </div>
            </div>
          ) : (
            <div className="space-y-5 sm:space-y-6">
              <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-6">
                <p className="text-center text-2xl font-extrabold leading-[1.28] sm:text-right sm:text-4xl">
                  {teamText(match.teamA, match.placeholderA, match.def, "a")}
                </p>
                <div className="flex items-center justify-center gap-3">
                  <span aria-hidden className="h-px w-8 bg-line-strong sm:hidden" />
                  <span className="inline-flex items-center rounded-full border border-hairline bg-surface-2 px-3 py-1 text-xs font-semibold leading-[1.2] text-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    {tr.hero.vs}
                  </span>
                  <span aria-hidden className="h-px w-8 bg-line-strong sm:hidden" />
                </div>
                <p className="text-center text-2xl font-extrabold leading-[1.28] sm:text-left sm:text-4xl">
                  {teamText(match.teamB, match.placeholderB, match.def, "b")}
                </p>
              </div>

              <div className="flex flex-col items-center gap-3 border-t border-line pt-5 sm:pt-6">
                <Countdown to={match.startsAt} />
                <p className="text-sm leading-[1.5] text-muted">
                  {match.startsAt !== null
                    ? `${tr.hero.startsAt}: ${formatTime(match.startsAt)}`
                    : tr.schedule.knockoutNote}
                </p>
                <CopyScoreButton match={match} className="mt-1" />
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
