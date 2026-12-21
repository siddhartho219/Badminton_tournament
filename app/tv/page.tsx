"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/Countdown";
import { Scoreboard } from "@/components/Scoreboard";
import { Badge, Card } from "@/components/ui";
import { SEASON, TOURNAMENT } from "@/lib/config";
import { bn, dateBn, dayInfo, teamName, timeBn } from "@/lib/format";
import { broadcastTransition, EASE_BROADCAST, NAV_SPRING, springOrInstant } from "@/lib/motion";
import { TEAM_BY_ID } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import type { MatchView } from "@/lib/tournament";
import type { GroupId } from "@/lib/types";

const CYCLE_MS = 15_000;

const SLIDES = [
  { id: "live", label: "এখন চলছে" },
  { id: "upcoming", label: "পরের ৩ ম্যাচ" },
  { id: "groups", label: "গ্রুপ টেবিল" },
  { id: "bracket", label: "নকআউট" },
] as const;

function TvLiveSlide({ live, next, reduced }: { live: MatchView | null; next: MatchView | null; reduced: boolean | null }) {
  const m = live ?? next;
  if (!m) {
    return (
      <Card padding="lg" className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="eyebrow text-volt">টুর্নামেন্ট শেষ</p>
        <p className="mt-4 text-4xl font-extrabold sm:text-6xl">সব ম্যাচ সম্পন্ন হয়েছে</p>
      </Card>
    );
  }
  const day = dayInfo(m.def.day);
  return (
    <Card padding="none" className="overflow-hidden border-line-strong">
      <motion.div
        aria-hidden
        initial={reduced ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={broadcastTransition(reduced, 0.55)}
        className="h-1.5 w-full origin-left"
        style={{ background: day?.accent ?? "var(--color-volt)" }}
      />
      <div className="space-y-8 p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <div className="flex items-center gap-3">
            {live ? (
              <Badge variant="status" status="live" className="px-4 py-1 text-base">
                এখন চলছে
              </Badge>
            ) : (
              <span className="text-xl font-bold text-volt sm:text-2xl">পরের ম্যাচ</span>
            )}
            <span className="text-lg text-muted sm:text-xl">ম্যাচ {bn(m.def.no)}</span>
          </div>
          <Badge variant="day" accent={day?.accent} className="px-4 py-1 text-sm sm:text-base">
            {day && m.startsAt !== null
              ? `${day.bn} · ${dateBn(m.def.day)} · ${timeBn(m.startsAt)}`
              : "তারিখ ঘোষণা হবে"}
          </Badge>
        </div>

        {live ? (
          <Scoreboard v={m} hero />
        ) : (
          <div className="space-y-10 py-6">
            <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto_1fr]">
              <p className="text-center text-4xl font-extrabold leading-tight sm:text-right sm:text-6xl">
                {teamName(m.teamA, m.placeholderA)}
              </p>
              <span className="mx-auto inline-flex rounded-full border border-line-strong bg-surface-2 px-5 py-2 text-lg font-bold text-muted">
                বনাম
              </span>
              <p className="text-center text-4xl font-extrabold leading-tight sm:text-left sm:text-6xl">
                {teamName(m.teamB, m.placeholderB)}
              </p>
            </div>
            <div className="flex justify-center">
              <Countdown to={m.startsAt} />
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function TvUpcomingSlide({ matches, reduced }: { matches: MatchView[]; reduced: boolean | null }) {
  if (matches.length === 0) {
    return (
      <Card padding="lg" className="flex min-h-[60vh] items-center justify-center text-center">
        <p className="text-3xl font-bold text-muted">আর কোনো ম্যাচ বাকি নেই।</p>
      </Card>
    );
  }
  return (
    <div className="space-y-5">
      {matches.map((m, i) => {
        const day = dayInfo(m.def.day);
        return (
          <motion.div
            key={m.def.id}
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={broadcastTransition(reduced, 0.35, i * 0.06)}
          >
            <Card padding="none" className="overflow-hidden border-line-strong">
              <div className="flex items-stretch">
                <div aria-hidden className="w-2 shrink-0" style={{ background: day?.accent ?? "var(--color-volt)" }} />
                <div className="grid flex-1 grid-cols-1 items-center gap-4 p-5 sm:grid-cols-[auto_1fr_auto] sm:p-8">
                  <div className="sm:border-r sm:border-line sm:pr-6">
                    <p className="text-sm text-muted">ম্যাচ</p>
                    <p className="num text-5xl text-volt">{m.def.no}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold leading-snug sm:text-4xl">
                      {teamName(m.teamA, m.placeholderA)}{" "}
                      <span className="text-lg font-medium text-muted sm:text-2xl">বনাম</span>{" "}
                      {teamName(m.teamB, m.placeholderB)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                    <Badge variant="day" accent={day?.accent} className="px-3 py-1 text-sm">
                      {day ? `${day.bn} · ${dateBn(m.def.day)}` : "তারিখ ঘোষণা হবে"}
                    </Badge>
                    <p className="text-xl font-bold tabular-nums text-muted sm:text-2xl">
                      {m.startsAt !== null ? timeBn(m.startsAt) : "তারিখ পরে"}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function TvGroupsSlide() {
  const { t } = useTournament();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {(["A", "B"] as GroupId[]).map((g) => (
        <Card key={g} padding="none" className="overflow-hidden border-line-strong">
          <div className="flex items-center justify-between border-b border-line px-6 py-4">
            <h2 className="text-3xl font-extrabold">গ্রুপ {g}</h2>
            {t.groupDone[g] && (
              <Badge variant="status" status="done">
                গ্রুপ শেষ
              </Badge>
            )}
          </div>
          <table className="w-full text-left text-lg sm:text-xl">
            <caption className="sr-only">গ্রুপ {g} পয়েন্ট টেবিল</caption>
            <thead className="text-sm text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="px-5 py-3">#</th>
                <th scope="col" className="px-3 py-3">জুটি</th>
                <th scope="col" className="px-3 py-3 text-center">জয়</th>
                <th scope="col" className="px-3 py-3 text-center">হার</th>
                <th scope="col" className="px-5 py-3 text-center">ব্যবধান</th>
              </tr>
            </thead>
            <tbody>
              {t.standings[g].map((r, i) => (
                <tr
                  key={r.teamId}
                  className={`${
                    i === 1
                      ? "border-b-2 border-volt-line"
                      : i < 3
                        ? "border-b border-line"
                        : ""
                  } ${i < 2 ? "bg-volt-soft" : ""}`}
                >
                  <td className={`px-5 py-4 font-extrabold tabular-nums ${i < 2 ? "text-volt" : "text-muted"}`}>
                    {bn(i + 1)}
                  </td>
                  <td className="px-3 py-4 font-bold">{TEAM_BY_ID[r.teamId].bn}</td>
                  <td className="px-3 py-4 text-center font-bold tabular-nums">{bn(r.won)}</td>
                  <td className="px-3 py-4 text-center tabular-nums text-muted">{bn(r.lost)}</td>
                  <td className="px-5 py-4 text-center font-bold tabular-nums">
                    {r.pd > 0 ? `+${bn(r.pd)}` : r.pd < 0 ? `−${bn(-r.pd)}` : bn(0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ))}
    </div>
  );
}

function TvBracketSlide() {
  const { t } = useTournament();
  const sf1 = t.byId["M13"];
  const sf2 = t.byId["M14"];
  const fin = t.byId["M15"];

  const slot = (v: MatchView, title: string) => (
    <Card padding="md" className={`rounded-2xl ${v.status === "done" ? "border-volt-line" : "border-line-strong"}`}>
      <p className="mb-3 border-b border-line pb-2 text-sm font-bold text-muted">{title}</p>
      {(["a", "b"] as const).map((s) => (
        <div
          key={s}
          className={`flex items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-2xl sm:text-3xl ${
            v.winner === s ? "bg-volt-soft font-extrabold text-volt" : "font-semibold"
          }`}
        >
          <span>{s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB)}</span>
          {v.status !== "scheduled" && <span className="num text-4xl">{v.score[s]}</span>}
        </div>
      ))}
    </Card>
  );

  return (
    <div className="grid items-center gap-6 lg:grid-cols-3">
      <div className="space-y-6">
        {slot(sf1, "সেমিফাইনাল ১")}
        {slot(sf2, "সেমিফাইনাল ২")}
      </div>
      <div>{slot(fin, "ফাইনাল")}</div>
      <div>
        <Card variant={t.champion ? "volt" : "default"} padding="lg" className="text-center">
          <p className="eyebrow text-volt">চ্যাম্পিয়ন {bn(SEASON)}</p>
          <p className="mt-4 text-4xl font-extrabold sm:text-5xl">{t.champion?.bn ?? "—"}</p>
          {t.runnerUp && <p className="mt-3 text-xl text-muted">রানার্স-আপ: {t.runnerUp.bn}</p>}
        </Card>
      </div>
    </div>
  );
}

/**
 * Read-only full-screen hall TV display.
 * Auto-cycles: live match -> next 3 matches -> group tables -> bracket every 15s.
 */
export default function TvPage() {
  const { t, ready } = useTournament();
  const reduced = useReducedMotion();
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDES.length);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  const currentSlide = SLIDES[slideIndex];
  const nextThree = t.views
    .filter((v) => v.status === "scheduled" && v.def.id !== t.live?.def.id)
    .slice(0, 3);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1440px] flex-col justify-between gap-6">
      {/* Minimal broadcast top bar (read-only) */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <span aria-hidden className="inline-block size-3 rounded-full bg-volt" />
          <h1 className="text-2xl font-extrabold sm:text-3xl">
            {TOURNAMENT.shortBn} <span className="text-volt">{bn(SEASON)}</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span
            data-tv-slide={currentSlide.id}
            className="text-lg font-bold text-volt sm:text-xl"
          >
            {currentSlide.label}
          </span>
          <div className="flex items-center gap-2" aria-hidden>
            {SLIDES.map((s, i) => (
              <span
                key={s.id}
                className="relative inline-flex h-2 w-6 items-center justify-center overflow-hidden rounded-full bg-line-strong"
              >
                {i === slideIndex && (
                  <motion.span
                    layoutId="tv-slide-indicator"
                    transition={springOrInstant(reduced, NAV_SPRING)}
                    className="absolute inset-0 rounded-full bg-volt"
                  />
                )}
              </span>
            ))}
          </div>
          <button
            type="button"
            data-tv-pause={paused ? "paused" : "playing"}
            aria-pressed={paused}
            aria-label={paused ? "স্বয়ংক্রিয় পরিবর্তন চালু করুন" : "স্বয়ংক্রিয় পরিবর্তন থামান"}
            onClick={() => setPaused((p) => !p)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface-2 px-4 text-sm font-semibold text-fg transition hover:border-volt-line hover:text-volt"
          >
            {paused ? (
              <>
                <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5 text-volt" aria-hidden="true">
                  <path d="M4 2.5 13 8l-9 5.5V2.5Z" />
                </svg>
                <span>চালু করুন</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5 text-muted" aria-hidden="true">
                  <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
                  <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
                </svg>
                <span>বিরতি</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Active slide content (horizontal slide + cross-fade) */}
      <div className="flex-1 content-center overflow-x-clip">
        {!ready ? (
          <p className="text-center text-2xl text-muted">লোড হচ্ছে…</p>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={reduced ? false : { opacity: 0, x: 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? undefined : { opacity: 0, x: -36 }}
              transition={{ duration: reduced ? 0 : 0.36, ease: EASE_BROADCAST }}
            >
              {currentSlide.id === "live" && <TvLiveSlide live={t.live} next={t.next} reduced={reduced} />}
              {currentSlide.id === "upcoming" && <TvUpcomingSlide matches={nextThree} reduced={reduced} />}
              {currentSlide.id === "groups" && <TvGroupsSlide />}
              {currentSlide.id === "bracket" && <TvBracketSlide />}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Subtle 15s cycle progress bar (static when paused or under reduced motion) */}
      <div aria-hidden className="h-1 w-full overflow-hidden rounded-full bg-line">
        {reduced || paused ? (
          <div className="h-full w-full bg-volt/45" />
        ) : (
          <motion.div
            key={slideIndex}
            className="h-full origin-left bg-volt"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: CYCLE_MS / 1000, ease: "linear" }}
          />
        )}
      </div>
    </div>
  );
}
