"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, PageHeader, Section } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { activeDayOnScroll, groupMatchesByDay, pickScrollTargetMatchId, todayDhaka } from "@/lib/schedule-helpers";
import { useTournament } from "@/lib/store";
import { useNow } from "@/lib/useNow";

export default function SchedulePage() {
  const { t, ready } = useTournament();
  const { tr, formatDate, dayName } = useI18n();
  const now = useNow();
  const reduced = useReducedMotion();

  const grouped = useMemo(() => groupMatchesByDay(t.views), [t.views]);
  const visibleDays = useMemo(
    () => grouped.days.filter((g) => g.matches.length > 0),
    [grouped.days],
  );

  const [activeDay, setActiveDay] = useState<string>(visibleDays[0]?.date ?? "");
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const autoScrolledRef = useRef(false);

  const today = now !== null ? todayDhaka(now) : null;
  const targetMatchId = pickScrollTargetMatchId(t.views);

  // Scroll-spy: update active day tab based on section positions relative to viewport.
  const updateActiveDay = useCallback(() => {
    const offsets = visibleDays.map((g) => {
      const el = sectionRefs.current[g.date];
      const top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
      return { date: g.date, top };
    });
    const next = activeDayOnScroll(offsets, window.scrollY, 200);
    if (next) setActiveDay(next);
  }, [visibleDays]);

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
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:gap-2">
              {visibleDays.map((g) => {
                const isActive = activeDay === g.date;
                const isToday = today === g.date;
                return (
                  <button
                    key={g.date}
                    type="button"
                    onClick={() => jumpToDay(g.date)}
                    aria-pressed={isActive}
                    data-day-tab={g.date}
                    data-active={isActive ? "true" : "false"}
                    className={`relative flex min-h-[44px] flex-1 shrink-0 cursor-pointer flex-col items-center justify-center rounded-2xl border px-2 py-1.5 text-center transition sm:flex-initial sm:flex-row sm:gap-2 sm:px-4 ${
                      isActive
                        ? "border-line-strong bg-surface-2 text-fg"
                        : "border-line bg-surface/70 text-muted hover:border-line-strong hover:text-fg"
                    } ${isToday ? "ring-1 ring-volt/60" : ""}`}
                  >
                    <span className="flex items-center gap-1 text-[11px] font-bold leading-[1.2] sm:gap-1.5 sm:text-sm">
                      <span aria-hidden className="inline-block size-2 shrink-0 rounded-full" style={{ background: g.accent }} />
                      <span className="whitespace-nowrap">{dayName(g.date)}</span>
                    </span>
                    {isToday && (
                      <Badge variant="day" accent={g.accent} className="mt-0.5 px-1.5 py-0 text-[10px] sm:mt-0">
                        {tr.schedule.today}
                      </Badge>
                    )}
                    {isActive && (
                      <span
                        aria-hidden
                        className="absolute inset-x-3 bottom-0 h-0.5 rounded-full"
                        style={{ background: g.accent }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="space-y-12">
            {visibleDays.map((g) => {
              const matches = g.matches;
              const done = matches.filter((v) => v.status === "done").length;
              const isToday = today === g.date;
              return (
                <div
                  key={g.date}
                  id={`day-${g.date}`}
                  ref={(el) => {
                    sectionRefs.current[g.date] = el;
                  }}
                  className="scroll-mt-36"
                >
                  <Section
                    accent={g.accent}
                    rule
                    title={
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>{dayName(g.date, true)}</span>
                        <span className="text-base font-normal text-muted">{formatDate(g.date)}</span>
                        {isToday && (
                          <Badge variant="day" accent={g.accent}>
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
                        return (
                          <Reveal key={v.def.id} delay={i * 0.05}>
                            <div
                              id={`match-${v.def.id}`}
                              data-next-match={isTarget ? "true" : undefined}
                              className={`scroll-mt-36 rounded-2xl ${isTarget ? "ring-1 ring-volt-line" : ""}`}
                            >
                              <MatchRow v={v} />
                            </div>
                          </Reveal>
                        );
                      })}
                    </div>
                  </Section>
                </div>
              );
            })}

            {/* Separate Knockout / TBD Stage card (matches with no assigned date) */}
            {(() => {
              const koMatches = grouped.tbd;
              const koDone = koMatches.filter((v) => v.status === "done").length;
              if (koMatches.length === 0) return null;
              return (
                <section id="knockout-stage" data-knockout-section="true" className="scroll-mt-36">
                  <Card
                    padding="none"
                    className="surface-hairline overflow-hidden border-volt-line/40 bg-surface/90"
                  >
                    <div aria-hidden className="h-[3px] w-full bg-volt/80" />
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
                            <Reveal key={v.def.id} delay={i * 0.05}>
                              <div
                                id={`match-${v.def.id}`}
                                data-next-match={isTarget ? "true" : undefined}
                                className={`scroll-mt-36 rounded-2xl ${isTarget ? "ring-1 ring-volt-line" : ""}`}
                              >
                                <MatchRow v={v} />
                              </div>
                            </Reveal>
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
