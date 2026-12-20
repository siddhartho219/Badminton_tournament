"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { Badge, PageHeader, Section } from "@/components/ui";
import { DAYS } from "@/lib/config";
import { bn, dateBn } from "@/lib/format";
import { activeDayOnScroll, pickScrollTargetMatchId, todayDhaka } from "@/lib/schedule-helpers";
import { useTournament } from "@/lib/store";
import { useNow } from "@/lib/useNow";

export default function SchedulePage() {
  const { t, ready } = useTournament();
  const now = useNow();
  const reduced = useReducedMotion();

  const [activeDay, setActiveDay] = useState<string>(DAYS[0].date);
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
    const el = sectionRefs.current[date];
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="সূচি"
        title="ম্যাচ সূচি"
        description="প্রতি ম্যাচ ৩০ মিনিট · দিনে ৪টি · প্রতিটি জুটি দিনে একটি করে খেলে।"
      />

      {!ready ? (
        <div className="min-h-[65vh]">
          <p className="text-muted">লোড হচ্ছে…</p>
        </div>
      ) : (
        <>
          {/* Sticky day tabs with scroll-spy and day accents */}
          <nav
            aria-label="দিনের সূচি"
            className="sticky top-[57px] z-20 -mx-4 border-b border-line bg-bg/92 px-4 py-2 backdrop-blur-md sm:top-[61px]"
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
                    className={`relative flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-2xl border px-1.5 py-1.5 text-center transition sm:flex-row sm:gap-2 sm:px-4 ${
                      isActive
                        ? "border-line-strong bg-surface-2 text-fg"
                        : "border-line bg-surface/70 text-muted hover:border-line-strong hover:text-fg"
                    } ${isToday ? "ring-1 ring-volt/60" : ""}`}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                      <span aria-hidden className="inline-block size-2 rounded-full" style={{ background: d.accent }} />
                      <span>{d.bn}</span>
                    </span>
                    {isToday && (
                      <Badge variant="day" accent={d.accent} className="mt-0.5 px-1.5 py-0 text-[10px] sm:mt-0">
                        আজ
                      </Badge>
                    )}
                    {isActive && (
                      <span
                        aria-hidden
                        className="absolute inset-x-3 bottom-0 h-0.5 rounded-full"
                        style={{ background: d.accent }}
                      />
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
                        <span>{d.bn}</span>
                        <span className="text-base font-normal text-muted">{dateBn(d.date)}</span>
                        {isToday && (
                          <Badge variant="day" accent={d.accent}>
                            আজ
                          </Badge>
                        )}
                      </span>
                    }
                    meta={
                      <Badge variant="status" status={done === matches.length ? "done" : "scheduled"}>
                        {bn(done)}/{bn(matches.length)} শেষ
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
          </div>
        </>
      )}
    </div>
  );
}
