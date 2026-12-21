"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MatchRow } from "@/components/MatchRow";
import { Badge, Card, PageHeader, Section } from "@/components/ui";
import { DAYS } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { broadcastTransition, NAV_SPRING, REVEAL_VIEWPORT, springOrInstant } from "@/lib/motion";
import { activeDayOnScroll, pickScrollTargetMatchId, todayDhaka } from "@/lib/schedule-helpers";
import { useTournament } from "@/lib/store";
import { useNow } from "@/lib/useNow";

export default function SchedulePage() {
  const { t, ready } = useTournament();
  const { tr, formatDate, dayName } = useI18n();
  const now = useNow();
  const reduced = useReducedMotion();

  const [activeDay, setActiveDay] = useState<string>(DAYS[0].date);
  const [dayReplay, setDayReplay] = useState<Record<string, number>>({});
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const autoScrolledRef = useRef(false);

  const today = now !== null ? todayDhaka(now) : null;
  const targetMatchId = pickScrollTargetMatchId(t.views);

  // Scroll-spy: update active day tab based on section positions relative to viewport.
  const updateActiveDay = useCallback(() => {
    const offsets = DAYS.map((d) => {
      const el = sectionRefs.current[d.date];
      const top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
      return { date: d.date, top };
    });
    const next = activeDayOnScroll(offsets, window.scrollY, 200);
    if (next) setActiveDay(next);
  }, []);

  useEffect(() => {
    if (!ready) return;
    updateActiveDay();
    window.addEventListener("scroll", updateActiveDay, { passive: true });
    window.addEventListener("resize", updateActiveDay, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateActiveDay);
      window.removeEventListener("resize", updateActiveDay);
    };
  }, [ready, updateActiveDay]);

  // Auto-scroll once to the current/next match on load (skip when M01 is next so header stays in view).
  useEffect(() => {
    if (!ready || autoScrolledRef.current) return;
    autoScrolledRef.current = true;
    if (!targetMatchId || targetMatchId === t.views[0]?.def.id) return;
    const el = document.getElementById(`match-${targetMatchId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  }, [ready, targetMatchId, t.views, reduced]);

  const jumpToDay = (date: string) => {
    setActiveDay(date);
    setDayReplay((prev) => ({ ...prev, [date]: (prev[date] ?? 0) + 1 }));
    const el = sectionRefs.current[date];
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2.5">
        <PageHeader
          eyebrow={tr.schedule.eyebrow}
          title={tr.schedule.title}
          description={tr.schedule.desc}
        />
        <p className="rounded-2xl border border-line bg-surface/80 px-3.5 py-2.5 text-xs leading-[1.55] text-muted sm:text-sm">
          {tr.schedule.earlyNote}
        </p>
      </div>

      {!ready ? (
        <div className="min-h-[65vh]">
          <p className="text-muted">{tr.hero.loading}</p>
        </div>
      ) : (
        <>
          {/* Sticky day tabs with scroll-spy and day accents */}
          <nav
            aria-label={tr.schedule.dayNavLabel}
            className="sticky top-[57px] z-20 -mx-4 border-b border-line bg-bg/92 px-4 py-2 backdrop-blur-md md:top-[61px]"
          >
            <div className="grid grid-cols-4 gap-1.5 sm:flex sm:gap-2">
              {DAYS.map((d) => {
                const isActive = activeDay === d.date;
                const isToday = today === d.date;
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => jumpToDay(d.date)}
                    aria-pressed={isActive}
                    data-day-tab={d.date}
                    data-active={isActive ? "true" : "false"}
                    className={`relative flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-2xl border px-1 py-1.5 text-center transition-colors sm:flex-row sm:gap-2 sm:px-4 ${
                      isActive
                        ? "border-transparent text-fg"
                        : "border-line bg-surface/70 text-muted hover:border-line-strong hover:text-fg"
                    } ${isToday ? "ring-1 ring-volt/60" : ""}`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="schedule-day-pill"
                        aria-hidden
                        transition={springOrInstant(reduced, NAV_SPRING)}
                        className="absolute inset-0 rounded-2xl border border-line-strong bg-surface-2"
                      >
                        <span
                          className="absolute inset-x-3 bottom-0 h-0.5 rounded-full"
                          style={{ background: d.accent }}
                        />
                      </motion.span>
                    )}
                    <span className="relative z-10 flex items-center gap-1 text-[11px] font-bold leading-[1.2] sm:gap-1.5 sm:text-sm">
                      <span aria-hidden className="inline-block size-2 shrink-0 rounded-full" style={{ background: d.accent }} />
                      <span className="whitespace-nowrap">{dayName(d.date)}</span>
                    </span>
                    {isToday && (
                      <Badge variant="day" accent={d.accent} className="relative z-10 mt-0.5 px-1.5 py-0 text-[10px] sm:mt-0">
                        {tr.schedule.today}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="space-y-12">
            {DAYS.map((d) => {
              const matches = t.views.filter((v) => v.def.day === d.date);
              const done = matches.filter((v) => v.status === "done").length;
              const isToday = today === d.date;
              return (
                <div
                  key={d.date}
                  id={`day-${d.date}`}
                  ref={(el) => {
                    sectionRefs.current[d.date] = el;
                  }}
                  className="scroll-mt-36"
                >
                  <Section
                    accent={d.accent}
                    rule
                    title={
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>{dayName(d.date, true)}</span>
                        <span className="text-base font-normal text-muted">{formatDate(d.date)}</span>
                        {isToday && (
                          <Badge variant="day" accent={d.accent}>
                            {tr.schedule.today}
                          </Badge>
                        )}
                      </span>
                    }
                    meta={
                      <Badge variant="status" status={done === matches.length ? "done" : "scheduled"}>
                        {tr.schedule.doneCount(done, matches.length)}
                      </Badge>
                    }
                  >
                    <div className="space-y-2">
                      {matches.map((v, i) => {
                        const isTarget = v.def.id === targetMatchId;
                        const replayKey = dayReplay[d.date] ?? 0;
                        return (
                          <motion.div
                            key={`${v.def.id}-${replayKey}`}
                            initial={reduced ? false : { opacity: 0, y: 12 }}
                            animate={replayKey > 0 ? { opacity: 1, y: 0 } : undefined}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={REVEAL_VIEWPORT}
                            transition={broadcastTransition(reduced, 0.24, i * 0.035)}
                          >
                            <div
                              id={`match-${v.def.id}`}
                              data-next-match={isTarget ? "true" : undefined}
                              className={`scroll-mt-36 rounded-2xl ${isTarget ? "ring-1 ring-volt-line" : ""}`}
                            >
                              <MatchRow v={v} />
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </Section>
                </div>
              );
            })}

            {/* Separate Knockout Stage card (M13–M15, Date TBD) */}
            {(() => {
              const koMatches = t.views.filter((v) => v.def.stage !== "group");
              const koDone = koMatches.filter((v) => v.status === "done").length;
              if (koMatches.length === 0) return null;
              return (
                <section id="knockout-stage" data-knockout-section="true" className="scroll-mt-36">
                  <Card
                    padding="none"
                    className="surface-hairline overflow-hidden border-volt-line/40 bg-surface/90"
                  >
                    <motion.div
                      aria-hidden
                      initial={reduced ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={REVEAL_VIEWPORT}
                      transition={broadcastTransition(reduced, 0.55)}
                      className="volt-hairline-shimmer h-[3px] w-full origin-left bg-volt/85"
                    />
                    <div className="space-y-4 p-4 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span aria-hidden className="h-6 w-1 shrink-0 rounded-full bg-volt" />
                            <h2 className="text-2xl font-bold leading-snug sm:text-3xl">
                              {tr.schedule.knockoutTitle}
                            </h2>
                          </div>
                          <p className="pl-3.5 text-xs leading-[1.5] text-muted sm:text-sm">
                            {tr.schedule.knockoutNote}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="neutral" className="border-volt-line/45 bg-volt-soft text-volt">
                            {tr.status.tbdFull}
                          </Badge>
                          <Badge variant="status" status={koDone === koMatches.length ? "done" : "scheduled"}>
                            {tr.schedule.doneCount(koDone, koMatches.length)}
                          </Badge>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {koMatches.map((v, i) => {
                          const isTarget = v.def.id === targetMatchId;
                          return (
                            <motion.div
                              key={v.def.id}
                              initial={reduced ? false : { opacity: 0, y: 12 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              viewport={REVEAL_VIEWPORT}
                              transition={broadcastTransition(reduced, 0.24, i * 0.035)}
                            >
                              <div
                                id={`match-${v.def.id}`}
                                data-next-match={isTarget ? "true" : undefined}
                                className={`scroll-mt-36 rounded-2xl ${isTarget ? "ring-1 ring-volt-line" : ""}`}
                              >
                                <MatchRow v={v} />
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  </Card>
                </section>
              );
            })()}
          </div>
        </>
      )}
    </div>
  );
}
