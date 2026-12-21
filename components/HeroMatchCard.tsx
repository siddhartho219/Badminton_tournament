"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { Scoreboard } from "@/components/Scoreboard";
import { Badge, Card } from "@/components/ui";
import { dayInfo } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { broadcastTransition } from "@/lib/motion";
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
  const reduced = useReducedMotion();
  const day = dayInfo(match.def.day);
  const accent = day?.accent ?? "var(--color-volt)";
  const stageText =
    match.def.stage === "group" && match.def.group
      ? `${tr.hero.match} ${digits(match.def.no)} · ${tr.hero.group} ${match.def.group}`
      : `${tr.hero.match} ${digits(match.def.no)} · ${match.def.stage === "sf" ? tr.hero.sf : tr.hero.final}`;

  return (
    <div className="relative">
      {/* Subtle radial arena spotlight behind the hero match card */}
      <motion.div
        aria-hidden
        initial={reduced ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={broadcastTransition(reduced, 0.7)}
        className="hero-spotlight pointer-events-none absolute -inset-x-4 -top-10 -bottom-6 -z-10 rounded-[2.5rem] sm:-inset-x-10"
      />

      <Card padding="none" className="surface-hairline relative overflow-hidden border-hairline">
        {/* Day-accent top hairline wipe */}
        <motion.div
          aria-hidden
          initial={reduced ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={broadcastTransition(reduced, 0.55, 0.08)}
          className="h-[3px] w-full origin-left"
          style={{ background: accent }}
        />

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
            {day && match.startsAt !== null ? (
              <Badge variant="day" accent={accent}>
                {dayName(match.def.day)} · {formatDate(match.def.day)}
              </Badge>
            ) : (
              <Badge variant="neutral" className="border-volt-line/45 bg-volt-soft text-volt">
                {tr.status.tbdFull}
              </Badge>
            )}
          </div>

          {isLive ? (
            <Link href={`/match/${match.def.id}`} className="group block rounded-2xl transition">
              <Scoreboard v={match} />
              <div className="card-lift mt-5 flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-volt-line bg-volt-soft px-4 text-sm font-bold text-volt group-hover:bg-volt/20">
                <span>{tr.hero.viewLive}</span>
                <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
              </div>
            </Link>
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
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
