"use client";

import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { Scoreboard } from "@/components/Scoreboard";
import { Badge, Card } from "@/components/ui";
import { bn, dateBn, dayInfo, teamName, timeBn } from "@/lib/format";
import type { MatchView } from "@/lib/tournament";

const STAGE_LABEL = { group: "গ্রুপ পর্ব", sf: "সেমিফাইনাল", final: "ফাইনাল" } as const;

export interface HeroMatchCardProps {
  match: MatchView;
  isLive: boolean;
}

/**
 * High-contrast broadcast card for the home hero's live or next upcoming match.
 * Day accent drives the top hairline and date badge; tap target covers the card when live.
 */
export function HeroMatchCard({ match, isLive }: HeroMatchCardProps) {
  const day = dayInfo(match.def.day);
  const accent = day?.accent ?? "var(--color-volt)";
  const stageText =
    match.def.stage === "group" && match.def.group
      ? `ম্যাচ ${bn(match.def.no)} · গ্রুপ ${match.def.group}`
      : `ম্যাচ ${bn(match.def.no)} · ${STAGE_LABEL[match.def.stage]}`;

  return (
    <Card padding="none" className="relative overflow-hidden border-line-strong">
      {/* Day-accent top hairline */}
      <div aria-hidden className="h-1 w-full" style={{ background: accent }} />

      <div className="p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {isLive ? (
              <Badge variant="status" status="live" className="px-3 py-1">
                এখন চলছে
              </Badge>
            ) : (
              <p className="eyebrow text-volt">পরের ম্যাচ</p>
            )}
            <span className="text-xs text-muted">{stageText}</span>
          </div>
          <Badge variant="day" accent={accent}>
            {day?.bn} · {dateBn(match.def.day)}
          </Badge>
        </div>

        {isLive ? (
          <Link href={`/match/${match.def.id}`} className="group block rounded-2xl transition">
            <Scoreboard v={match} />
            <div className="mt-5 flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-volt-line bg-volt-soft px-4 text-sm font-bold text-volt transition group-hover:bg-volt/20">
              <span>লাইভ স্কোরবোর্ড দেখুন</span>
              <span aria-hidden className="transition group-hover:translate-x-1">→</span>
            </div>
          </Link>
        ) : (
          <div className="space-y-6">
            <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-6">
              <p className="text-center text-3xl font-extrabold leading-tight sm:text-right sm:text-4xl">
                {teamName(match.teamA, match.placeholderA)}
              </p>
              <div className="flex justify-center">
                <span className="inline-flex items-center rounded-full border border-line-strong bg-surface-2 px-3 py-1 text-xs font-semibold text-muted">
                  বনাম
                </span>
              </div>
              <p className="text-center text-3xl font-extrabold leading-tight sm:text-left sm:text-4xl">
                {teamName(match.teamB, match.placeholderB)}
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 border-t border-line pt-6">
              <Countdown to={match.startsAt} />
              <p className="text-sm text-muted">শুরু: {timeBn(match.startsAt)}</p>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
