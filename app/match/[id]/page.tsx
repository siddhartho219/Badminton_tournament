"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { notFound, useParams } from "next/navigation";
import { CopyScoreButton } from "@/components/CopyScoreButton";
import { Countdown } from "@/components/Countdown";
import { PushAlertButton } from "@/components/PushAlertButton";
import { RallyTimeline } from "@/components/RallyTimeline";
import { Scoreboard } from "@/components/Scoreboard";
import { Badge, Card, PageHeader } from "@/components/ui";
import { LABELS } from "@/lib/config";
import { dayInfo } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useTournament } from "@/lib/store";

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const { t, ready } = useTournament();
  const { tr, lang, digits, formatDate, formatTime, dayName, teamText } = useI18n();
  const reduced = useReducedMotion();

  if (!ready) {
    return (
      <div className="space-y-6">
        <PageHeader backHref="/schedule" backLabel={tr.matchPage.backLabel} eyebrow={tr.hero.match} />
        <div className="min-h-[55vh]">
          <p className="text-muted">{tr.hero.loading}</p>
        </div>
      </div>
    );
  }

  const v = t.byId[id];
  if (!v) notFound();
  const day = dayInfo(v.def.day);
  const stageLabel =
    v.def.stage === "group"
      ? tr.hero.groupStage
      : v.def.stage === "sf"
        ? tr.hero.sf
        : tr.hero.final;
  const isTbd = !day || v.startsAt === null;
  const scheduleDesc = isTbd
    ? `${tr.status.tbdFull} · ${tr.schedule.knockoutNote}`
    : `${dayName(v.def.day, true)}, ${formatDate(v.def.day)} · ${formatTime(v.startsAt!)}`;

  const calloutTeams = v.callout
    ? v.callout.sides
        .map((s) =>
          teamText(s === "a" ? v.teamA : v.teamB, s === "a" ? v.placeholderA : v.placeholderB, v.def, s),
        )
        .join(", ")
    : "";
  const calloutLabel = v.callout
    ? v.callout.kind === "gameBall"
      ? (lang === "en" ? LABELS.gameBall.en : LABELS.gameBall.bn)
      : (lang === "en" ? LABELS.hope.en : LABELS.hope.bn)
    : "";

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        backHref="/schedule"
        backLabel={tr.matchPage.backLabel}
        eyebrow={
          <span>
            {tr.hero.match} {digits(v.def.no)} · {stageLabel}
            {v.def.group ? ` · ${tr.hero.group} ${v.def.group}` : ""}
          </span>
        }
        description={scheduleDesc}
        actions={
          <div className="flex items-center gap-2">
            {v.status === "live" && (
              <Badge variant="status" status="live" className="px-3 py-1">
                {tr.status.live}
              </Badge>
            )}
            {isTbd ? (
              <Badge variant="neutral" className="border-volt-line/45 bg-volt-soft text-volt">
                {tr.status.tbd}
              </Badge>
            ) : (
              <Badge variant="day" accent={day.accent}>
                {dayName(v.def.day)}
              </Badge>
            )}
          </div>
        }
      />

      <Card
        padding="none"
        className={`overflow-hidden ${
          v.status === "live"
            ? "card-specular card-specular-live bg-surface-2"
            : v.status === "done"
              ? "card-specular card-specular-muted bg-surface/80"
              : "card-specular bg-surface"
        }`}
      >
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

          <div className="mt-6 flex flex-col items-center gap-3 border-t border-line pt-5 text-center">
            {v.status === "scheduled" &&
              (isTbd ? (
                <>
                  <Badge variant="neutral" className="border-volt-line/45 bg-volt-soft px-3.5 py-1 text-sm text-volt">
                    {tr.status.tbdFull}
                  </Badge>
                  <p className="text-xs text-muted sm:text-sm">{tr.schedule.knockoutNote}</p>
                </>
              ) : (
                <Countdown to={v.startsAt} />
              ))}
            {v.status === "live" && (
              <span className="text-sm font-semibold text-muted">
                {v.server
                  ? `${tr.matchPage.currentServe}: ${
                      v.server === "a"
                        ? teamText(v.teamA, v.placeholderA, v.def, "a")
                        : teamText(v.teamB, v.placeholderB, v.def, "b")
                    }`
                  : tr.matchPage.livePlay}
              </span>
            )}
            {v.status === "done" && (
              <span className="text-sm font-semibold text-muted">
                {tr.matchPage.finished}
                {v.winnerTeam ? ` · ${tr.matchPage.winner} ${lang === "en" ? v.winnerTeam.en : v.winnerTeam.bn}` : ""}
              </span>
            )}
            <CopyScoreButton match={v} />
          </div>
        </div>
      </Card>

      <PushAlertButton />

      <RallyTimeline v={v} />
    </div>
  );
}
