"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { notFound, useParams } from "next/navigation";
import { Countdown } from "@/components/Countdown";
import { RallyTimeline } from "@/components/RallyTimeline";
import { Scoreboard } from "@/components/Scoreboard";
import { Badge, Card, PageHeader } from "@/components/ui";
import { LABELS } from "@/lib/config";
import { bn, dateBn, dayInfo, teamName, timeBn } from "@/lib/format";
import { useTournament } from "@/lib/store";

const STAGE = { group: "গ্রুপ পর্ব", sf: "সেমিফাইনাল", final: "ফাইনাল" } as const;

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const { t, ready } = useTournament();
  const reduced = useReducedMotion();

  if (!ready) {
    return (
      <div className="space-y-6">
        <PageHeader backHref="/schedule" backLabel="← সূচিতে ফিরুন" eyebrow="ম্যাচ" />
        <div className="min-h-[55vh]">
          <p className="text-muted">লোড হচ্ছে…</p>
        </div>
      </div>
    );
  }

  const v = t.byId[id];
  if (!v) notFound();
  const day = dayInfo(v.def.day);
  const calloutTeams = v.callout
    ? v.callout.sides
        .map((s) => (s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB)))
        .join(", ")
    : "";
  const calloutLabel = v.callout
    ? v.callout.kind === "gameBall"
      ? LABELS.gameBall.bn
      : LABELS.hope.bn
    : "";

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        backHref="/schedule"
        backLabel="← সূচিতে ফিরুন"
        eyebrow={
          <span>
            ম্যাচ {bn(v.def.no)} · {STAGE[v.def.stage]}
            {v.def.group ? ` · গ্রুপ ${v.def.group}` : ""}
          </span>
        }
        description={`${day?.bn}, ${dateBn(v.def.day)} · ${timeBn(v.startsAt)}`}
        actions={
          <div className="flex items-center gap-2">
            {v.status === "live" && (
              <Badge variant="status" status="live" className="px-3 py-1">
                লাইভ
              </Badge>
            )}
            <Badge variant="day" accent={day?.accent}>
              {day?.bn}
            </Badge>
          </div>
        }
      />

      <Card padding="none" className="overflow-hidden border-line-strong">
        <div aria-hidden className="h-1 w-full" style={{ background: day?.accent ?? "var(--color-volt)" }} />
        <div className="p-4 sm:p-8">
          <Scoreboard v={v} hero />

          {/* Restrained callout banner at 13 (hope ball) or 14 (game ball) */}
          <AnimatePresence mode="wait">
            {v.callout && (
              <motion.div
                key={`${v.callout.kind}-${calloutTeams}`}
                initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5"
              >
                <div
                  className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-center text-sm font-bold sm:text-base ${
                    v.callout.kind === "gameBall"
                      ? "border-ember-line bg-ember-soft text-ember"
                      : "border-volt-line bg-volt-soft text-volt"
                  }`}
                >
                  <span>{calloutLabel}</span>
                  <span aria-hidden className="opacity-60">·</span>
                  <span className="text-fg">{calloutTeams}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-6 flex justify-center border-t border-line pt-5">
            {v.status === "scheduled" && <Countdown to={v.startsAt} />}
            {v.status === "live" && (
              <span className="text-sm font-semibold text-muted">
                {v.server
                  ? `বর্তমান সার্ভ: ${v.server === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB)}`
                  : "খেলা চলছে"}
              </span>
            )}
            {v.status === "done" && (
              <span className="text-sm font-semibold text-muted">
                ম্যাচ শেষ{v.winnerTeam ? ` · বিজয়ী ${v.winnerTeam.bn}` : ""}
              </span>
            )}
          </div>
        </div>
      </Card>

      <RallyTimeline v={v} />
    </div>
  );
}
