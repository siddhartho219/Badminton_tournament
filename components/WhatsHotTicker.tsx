"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui";
import { TBD_DAY } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { TEAM_BY_ID } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import type { GroupId } from "@/lib/types";

const SLIDE_COUNT = 5;
const SLIDE_DURATION_MS = 5000;

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden="true">
      <path d="M4.5 2.8a.6.6 0 0 1 .9-.5l8 4.9a.6.6 0 0 1 0 1l-8 4.9a.6.6 0 0 1-.9-.5V2.8Z" />
    </svg>
  );
}

/**
 * Self-contained 5-slide rotating TV Broadcast Carousel embedded directly on Home (/).
 * Auto-advances every 5s with a GPU-composited bottom volt progress bar; pauses on
 * hover/touch, manual toggle, and prefers-reduced-motion. Zero links to /tv.
 */
export function WhatsHotTicker() {
  const { t, ready } = useTournament();
  const { tr, lang, digits, formatDate, formatTime, dayName, teamText } = useI18n();
  const reduced = useReducedMotion();

  const [slide, setSlide] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);

  const isRunning = ready && !userPaused && !hoverPaused && !touchPaused && !reduced;

  useEffect(() => {
    if (!isRunning) return;
    const timer = setTimeout(() => {
      setSlide((prev) => (prev + 1) % SLIDE_COUNT);
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [isRunning, slide]);

  if (!ready) return null;

  const fmtSigned = (n: number) =>
    n > 0 ? `+${digits(n)}` : n < 0 ? `−${digits(-n)}` : digits(0);

  const latestDone = t.views.filter((v) => v.status === "done").slice(-1)[0] ?? null;

  // Slide badge meta
  const slideMeta = (() => {
    switch (slide) {
      case 0:
        return t.live
          ? { badge: tr.hot.liveBadge, title: tr.hotCarousel.liveTitle, liveStyle: true }
          : { badge: tr.hot.hotBadge, title: tr.hotCarousel.latestTitle, liveStyle: false };
      case 1:
        return { badge: tr.hotCarousel.groupATitle, title: tr.groups.homeTitle, liveStyle: false };
      case 2:
        return { badge: tr.hotCarousel.groupBTitle, title: tr.groups.homeTitle, liveStyle: false };
      case 3:
        return { badge: tr.hotCarousel.knockoutTitle, title: tr.bracket.title, liveStyle: false };
      default:
        return { badge: tr.hotCarousel.upNextTitle, title: tr.status.upcoming, liveStyle: false };
    }
  })();

  const renderGroupSlide = (gid: GroupId) => {
    const rows = t.standings[gid];
    return (
      <div className="space-y-1">
        <div className="grid grid-cols-[1.4rem_1fr_3.1rem_2.8rem] items-center gap-2 px-1 text-[10px] font-semibold text-muted sm:text-[11px]">
          <span>#</span>
          <span>{tr.groups.cols.pair}</span>
          <span className="text-center">{tr.hotCarousel.wlShort}</span>
          <span className="text-right">{tr.hotCarousel.ptsShort}</span>
        </div>
        {rows.map((r, i) => {
          const team = TEAM_BY_ID[r.teamId];
          const ptsTone =
            r.points > 0 ? "text-volt" : r.points < 0 ? "text-ember" : "text-muted";
          return (
            <div
              key={r.teamId}
              className={`grid grid-cols-[1.4rem_1fr_3.1rem_2.8rem] items-center gap-2 rounded-lg px-1.5 py-1 text-xs leading-[1.3] sm:text-sm ${
                i < 2 ? "bg-volt-soft/75" : ""
              }`}
            >
              <span className={`font-bold tabular-nums ${i < 2 ? "text-volt" : "text-muted"}`}>
                {digits(i + 1)}
              </span>
              <span className="truncate font-semibold text-fg">
                {lang === "en" ? team.en : team.bn}
              </span>
              <span className="text-center text-[11px] font-medium tabular-nums text-muted sm:text-xs">
                {digits(r.won)}–{digits(r.lost)}
              </span>
              <span className={`text-right font-extrabold tabular-nums ${ptsTone}`}>
                {fmtSigned(r.points)}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderSlide = () => {
    // Slide 1: Live / Latest match
    if (slide === 0) {
      if (t.live) {
        const a = teamText(t.live.teamA, t.live.placeholderA, t.live.def, "a");
        const b = teamText(t.live.teamB, t.live.placeholderB, t.live.def, "b");
        const srvName = t.live.server === "a" ? a : t.live.server === "b" ? b : null;
        return (
          <div className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-extrabold leading-snug text-fg sm:text-xl">
                {a} <span className="text-xs font-medium text-muted">{tr.hero.vs}</span> {b}
              </p>
              <p className="mt-1 truncate text-xs text-muted">
                {srvName ? `${tr.matchPage.currentServe}: ${srvName}` : tr.matchPage.livePlay}
              </p>
            </div>
            <div className="shrink-0 rounded-xl border border-volt-line/40 bg-bg/60 px-3 py-1.5 text-right">
              <span className="num text-3xl text-volt sm:text-4xl">
                {t.live.score.a}–{t.live.score.b}
              </span>
            </div>
          </div>
        );
      }
      if (latestDone && latestDone.winnerTeam && latestDone.loserTeam) {
        const winner = lang === "en" ? latestDone.winnerTeam.en : latestDone.winnerTeam.bn;
        const loser = lang === "en" ? latestDone.loserTeam.en : latestDone.loserTeam.bn;
        const hi = Math.max(latestDone.score.a, latestDone.score.b);
        const lo = Math.min(latestDone.score.a, latestDone.score.b);
        return (
          <div className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-extrabold leading-snug text-fg sm:text-xl">
                <span className="text-volt">{winner}</span>{" "}
                <span className="text-xs font-medium text-muted">{tr.hero.vs}</span> {loser}
              </p>
              <p className="mt-1 truncate text-xs text-muted tabular-nums">
                {tr.hot.latestText(winner, loser, hi, lo)}
              </p>
            </div>
            <div className="shrink-0 rounded-xl border border-line bg-bg/50 px-3 py-1.5 text-right">
              <span className="num text-3xl text-fg sm:text-4xl">
                {hi}–{lo}
              </span>
            </div>
          </div>
        );
      }
      return <p className="py-5 text-center text-sm text-muted">{tr.hotCarousel.noMatches}</p>;
    }

    // Slide 2: Group A
    if (slide === 1) return renderGroupSlide("A");

    // Slide 3: Group B
    if (slide === 2) return renderGroupSlide("B");

    // Slide 4: Knockout Bracket (SF1, SF2, Final)
    if (slide === 3) {
      const ko = [
        { label: tr.hotCarousel.sf1, v: t.byId["M13"] },
        { label: tr.hotCarousel.sf2, v: t.byId["M14"] },
        { label: tr.hotCarousel.final, v: t.byId["M15"] },
      ];
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {ko.map(({ label, v }) => {
            const a = teamText(v.teamA, v.placeholderA, v.def, "a");
            const b = teamText(v.teamB, v.placeholderB, v.def, "b");
            const isFinal = v.def.id === "M15";
            return (
              <div
                key={v.def.id}
                className={`rounded-xl border px-2.5 py-2 ${
                  isFinal ? "border-volt-line/40 bg-volt-soft/35" : "border-line bg-bg/45"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-extrabold ${isFinal ? "text-volt" : "text-muted"}`}>
                    {label}
                  </span>
                  {v.status === "scheduled" ? (
                    <span className="text-[10px] font-semibold text-muted">
                      {v.effectiveDay === TBD_DAY ? tr.status.tbd : formatDate(v.effectiveDay)}
                    </span>
                  ) : (
                    <span className="num text-base text-fg">
                      {v.score.a}–{v.score.b}
                    </span>
                  )}
                </div>
                <p className={`truncate text-xs leading-snug ${v.teamA ? "font-semibold text-fg" : "text-muted"}`}>
                  {a}
                </p>
                <p className={`truncate text-xs leading-snug ${v.teamB ? "font-semibold text-fg" : "text-muted"}`}>
                  {b}
                </p>
              </div>
            );
          })}
        </div>
      );
    }

    // Slide 5: Up Next / Tonight
    if (t.next) {
      const a = teamText(t.next.teamA, t.next.placeholderA, t.next.def, "a");
      const b = teamText(t.next.teamB, t.next.placeholderB, t.next.def, "b");
      const isTbd = t.next.effectiveDay === TBD_DAY;
      const dateStr = isTbd
        ? tr.status.tbdFull
        : `${dayName(t.next.effectiveDay)} · ${formatDate(t.next.effectiveDay)}`;
      const timeStr = t.next.startsAt !== null ? formatTime(t.next.startsAt) : tr.status.tbd;
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted tabular-nums">
              {tr.hero.match} {digits(t.next.def.no)} · {dateStr}
            </p>
            <p className="mt-1 truncate text-base font-extrabold leading-snug text-fg sm:text-xl">
              {a} <span className="text-xs font-medium text-muted">{tr.hero.vs}</span> {b}
            </p>
          </div>
          <div className="shrink-0 rounded-xl border border-volt-line/35 bg-volt-soft/45 px-3 py-1.5 text-center">
            <span className="block text-sm font-extrabold tabular-nums text-volt sm:text-base">
              {timeStr}
            </span>
          </div>
        </div>
      );
    }

    return <p className="py-5 text-center text-sm text-muted">{tr.hotCarousel.allDone}</p>;
  };

  return (
    <section
      aria-label="Broadcast highlights"
      data-whats-hot="true"
      data-carousel-slide={slide}
      data-carousel-paused={String(!isRunning)}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onTouchStart={() => setTouchPaused(true)}
      onTouchEnd={() => setTouchPaused(false)}
      onTouchCancel={() => setTouchPaused(false)}
      className={`card-specular relative overflow-hidden rounded-2xl border backdrop-blur-md transition-colors ${
        slideMeta.liveStyle
          ? "card-specular-live border-volt/45 bg-volt-soft/35"
          : "border-white/10 bg-surface/65"
      }`}
    >
      {/* Header row: badge + title + slide dots + pause/play */}
      <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant="status" status="live" className="px-2 py-0.5 text-[10px] sm:text-[11px]">
            {slideMeta.liveStyle && (
              <span aria-hidden="true" className="pulse inline-block size-1.5 rounded-full bg-bg" />
            )}
            {slideMeta.badge}
          </Badge>
          <span className="hidden truncate text-[11px] font-bold text-muted sm:inline">
            {slideMeta.title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <div className="flex items-center" role="tablist" aria-label="Broadcast slides">
            {Array.from({ length: SLIDE_COUNT }).map((_, i) => {
              const active = slide === i;
              return (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={tr.hotCarousel.slideAria(i + 1, SLIDE_COUNT)}
                  data-carousel-dot={i}
                  onClick={() => setSlide(i)}
                  className="flex h-7 w-5 cursor-pointer items-center justify-center rounded-full sm:w-6"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all ${
                      active ? "w-4 bg-volt" : "w-1.5 bg-white/25 hover:bg-white/50"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label={userPaused ? tr.hotCarousel.play : tr.hotCarousel.pause}
            aria-pressed={userPaused}
            data-carousel-toggle="true"
            onClick={() => setUserPaused((p) => !p)}
            className="ml-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-surface-2/80 text-muted transition hover:border-volt/50 hover:text-volt"
          >
            {userPaused ? <PlayIcon /> : <PauseIcon />}
          </button>
        </div>
      </div>

      {/* Rotating slide viewport */}
      <div className="min-h-[126px] px-3.5 py-2.5 sm:min-h-[116px] sm:px-4 sm:py-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slide}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {renderSlide()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Thin 2px bottom volt auto-advance progress bar (transform: scaleX only) */}
      <div aria-hidden="true" className="h-[2px] w-full bg-white/5">
        {isRunning ? (
          <motion.div
            key={`progress-${slide}`}
            data-carousel-bar="true"
            className="h-full w-full origin-left bg-volt"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: SLIDE_DURATION_MS / 1000, ease: "linear" }}
          />
        ) : (
          <div
            data-carousel-bar="true"
            className="h-full w-full origin-left bg-volt/30"
            style={{ transform: "scaleX(1)" }}
          />
        )}
      </div>
    </section>
  );
}
