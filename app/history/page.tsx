"use client";

import { motion, useReducedMotion, useScroll } from "motion/react";
import { useRef, type RefObject } from "react";
import { Reveal } from "@/components/Reveal";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
import { SEASON } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { buildSeasonTimeline, type SeasonSummary } from "@/lib/seasons";
import { useTournament } from "@/lib/store";

function SeasonTimelineTrack({
  trackRef,
  seasons,
  reduced,
}: {
  trackRef: RefObject<HTMLDivElement | null>;
  seasons: SeasonSummary[];
  reduced: boolean | null;
}) {
  const { tr, teamNameByString } = useI18n();
  const { scrollXProgress } = useScroll({ container: trackRef });

  return (
    <Reveal>
      <div
        ref={trackRef}
        aria-label={tr.history.timelineLabel}
        className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 pt-2"
      >
        {seasons.map((s) => {
          const isComing = s.status === "coming";
          const isDone = s.status === "done";
          return (
            <div
              key={s.year}
              data-season-card={s.year}
              className="relative w-[min(82vw,330px)] shrink-0 snap-start pt-6"
            >
              {/* Horizontal timeline rail & year node */}
              <span aria-hidden className="absolute inset-x-0 top-[11px] h-px bg-line-strong" />
              <span
                aria-hidden
                className={`absolute left-5 top-[6px] size-3 rounded-full border-2 border-bg ${
                  isComing ? "bg-line-strong" : "bg-volt"
                }`}
              />

              <Card
                variant={isComing ? "dashed" : isDone ? "volt" : "default"}
                padding="lg"
                className={`card-lift relative flex h-full min-h-[210px] flex-col overflow-hidden rounded-2xl ${
                  isComing
                    ? ""
                    : isDone
                      ? "shadow-[0_18px_46px_-26px_rgba(200,255,58,0.28)]"
                      : "border-volt-line/45 shadow-[0_18px_46px_-26px_rgba(200,255,58,0.2)]"
                }`}
              >
                {!isComing && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2px] bg-volt/85"
                  />
                )}
                <div className="flex items-center justify-between gap-3">
                  <p className={`num text-5xl ${isComing ? "text-muted" : "text-volt"}`}>{s.year}</p>
                  <Badge variant="status" status={isComing ? "scheduled" : isDone ? "done" : "live"}>
                    {isComing ? tr.status.coming : isDone ? tr.status.done : tr.status.ongoing}
                  </Badge>
                </div>

                <div className="mt-5 flex-1">
                  {isComing ? (
                    <p className="text-muted">{tr.history.comingDesc}</p>
                  ) : s.champion ? (
                    <>
                      <p className="text-xs font-semibold text-volt">{tr.history.champion}</p>
                      <p className="mt-1 text-2xl font-extrabold leading-snug">
                        {teamNameByString(s.champion)}
                      </p>
                      {s.runnerUp && (
                        <p className="mt-2 text-sm text-muted">
                          {tr.history.runnerUp}: {teamNameByString(s.runnerUp)}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-muted">{tr.history.noChampion}</p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
                  <span>
                    {isComing
                      ? tr.history.emptySlot
                      : tr.history.matchesDone(s.matchesPlayed, s.totalMatches)}
                  </span>
                  <span>{tr.history.seasonTag(s.year)}</span>
                </div>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Horizontal scroll progress indicator (static under reduced motion) */}
      <div aria-hidden className="mt-1 h-0.5 w-full overflow-hidden rounded-full bg-line">
        <motion.div
          className="h-full w-full origin-left bg-volt/80"
          style={{ scaleX: reduced ? 1 : scrollXProgress }}
        />
      </div>
      <p className="mt-2 text-xs text-muted sm:hidden">{tr.history.scrollHint}</p>
    </Reveal>
  );
}

export default function HistoryPage() {
  const { t, ready } = useTournament();
  const { tr } = useI18n();
  const reduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);

  const doneCount = ready ? t.views.filter((v) => v.status === "done").length : 0;
  const seasons = buildSeasonTimeline({
    year: SEASON,
    champion: ready ? (t.champion?.bn ?? null) : null,
    runnerUp: ready ? (t.runnerUp?.bn ?? null) : null,
    matchesPlayed: doneCount,
    totalMatches: t.views.length,
  });

  const scrollTrack = (dir: -1 | 1) => {
    trackRef.current?.scrollBy({
      left: dir * 320,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow={tr.history.eyebrow}
        title={tr.history.title}
        description={tr.history.desc}
        actions={
          <div className="hidden items-center gap-2 sm:flex">
            <Button variant="outline" size="sm" onClick={() => scrollTrack(-1)} aria-label={tr.history.prevYear}>
              ←
            </Button>
            <Button variant="outline" size="sm" onClick={() => scrollTrack(1)} aria-label={tr.history.nextYear}>
              →
            </Button>
          </div>
        }
      />

      {!ready ? (
        <div className="min-h-[45vh]">
          <p className="text-muted">{tr.hero.loading}</p>
        </div>
      ) : (
        <SeasonTimelineTrack trackRef={trackRef} seasons={seasons} reduced={reduced} />
      )}
    </div>
  );
}
