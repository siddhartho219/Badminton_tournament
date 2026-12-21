"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, PageHeader } from "@/components/ui";
import { SEASON } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { EASE_BROADCAST, REVEAL_VIEWPORT } from "@/lib/motion";
import { useTournament } from "@/lib/store";
import type { MatchView } from "@/lib/tournament";

function TrophyIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true" className="mx-auto text-volt">
      <path
        d="M8 5h12v5a6 6 0 0 1-12 0V5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path d="M8 7H5a2 2 0 0 0 2 5h1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M20 7h3a2 2 0 0 1-2 5h-1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 16v4M10 23h8M11 20h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Slot({ v, title }: { v: MatchView; title: string }) {
  const { tr, teamText } = useI18n();
  const isDone = v.status === "done";
  return (
    <Link href={`/match/${v.def.id}`} className="group block">
      <Card
        padding="sm"
        className={`card-lift rounded-2xl group-hover:border-line-strong group-hover:bg-surface-2 ${
          isDone ? "border-volt-line" : ""
        }`}
      >
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-line pb-2">
          <p className="text-xs font-semibold text-muted">{title}</p>
          {v.status === "live" && (
            <Badge variant="status" status="live">
              {tr.status.live}
            </Badge>
          )}
          {isDone && (
            <Badge variant="status" status="done">
              {tr.status.done}
            </Badge>
          )}
          {v.status === "scheduled" && v.startsAt === null && (
            <Badge variant="neutral" className="border-volt-line/35 bg-volt-soft text-volt">
              {tr.status.tbd}
            </Badge>
          )}
        </div>
        {(["a", "b"] as const).map((s) => {
          const name = teamText(
            s === "a" ? v.teamA : v.teamB,
            s === "a" ? v.placeholderA : v.placeholderB,
            v.def,
            s,
          );
          const known = s === "a" ? v.teamA : v.teamB;
          const isWinner = v.winner === s;
          return (
            <div
              key={s}
              data-winner-row={isWinner ? "true" : undefined}
              className={`flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 ${
                isWinner ? "bg-volt-soft" : ""
              }`}
            >
              <span className={`flex items-center gap-2 ${isWinner ? "font-bold text-volt" : known ? "font-medium" : "text-muted"}`}>
                {isWinner && <span aria-hidden className="inline-block size-1.5 shrink-0 rounded-full bg-volt" />}
                <span>{name}</span>
              </span>
              {v.status !== "scheduled" && <span className={`num text-xl ${isWinner ? "text-volt" : ""}`}>{v.score[s]}</span>}
            </div>
          );
        })}
      </Card>
    </Link>
  );
}

/** Draw-in connector from SF1 & SF2 into the Final, highlighting completed winner paths in volt. */
function SfConnector({ sf1Done, sf2Done, reduced }: { sf1Done: boolean; sf2Done: boolean; reduced: boolean }) {
  const paths = [
    { id: "sf1", d: "M0 25 H50 V50 H100", won: sf1Done },
    { id: "sf2", d: "M0 75 H50 V50 H100", won: sf2Done },
  ];

  return (
    <div aria-hidden className="relative hidden w-16 shrink-0 md:block">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        {paths.map((p) => (
          <motion.path
            key={`${p.id}-base`}
            d={p.d}
            stroke="var(--color-line-strong)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: reduced ? 1 : 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={REVEAL_VIEWPORT}
            transition={{ duration: reduced ? 0 : 0.75, ease: EASE_BROADCAST }}
          />
        ))}
        {paths
          .filter((p) => p.won)
          .map((p) => (
            <motion.path
              key={`${p.id}-win`}
              data-winner-path={p.id}
              d={p.d}
              stroke="var(--color-volt)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: reduced ? 0 : 0.85, ease: EASE_BROADCAST }}
            />
          ))}
      </svg>
    </div>
  );
}

/** Draw-in connector from Final into the Champion card. */
function FinalConnector({ done, reduced }: { done: boolean; reduced: boolean }) {
  return (
    <div aria-hidden className="relative hidden w-12 shrink-0 md:block">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        <motion.path
          d="M0 50 H100"
          stroke="var(--color-line-strong)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: reduced ? 1 : 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={REVEAL_VIEWPORT}
          transition={{ duration: reduced ? 0 : 0.65, delay: reduced ? 0 : 0.3, ease: EASE_BROADCAST }}
        />
        {done && (
          <motion.path
            data-winner-path="final"
            d="M0 50 H100"
            stroke="var(--color-volt)"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduced ? 0 : 0.7, ease: EASE_BROADCAST }}
          />
        )}
      </svg>
    </div>
  );
}

export default function BracketPage() {
  const { t, ready } = useTournament();
  const { tr, lang, digits } = useI18n();
  const reduced = Boolean(useReducedMotion());

  const sf1 = ready ? t.byId["M13"] : null;
  const sf2 = ready ? t.byId["M14"] : null;
  const fin = ready ? t.byId["M15"] : null;

  return (
    <div className="space-y-10 overflow-x-clip">
      <PageHeader
        eyebrow={tr.bracket.eyebrow}
        title={tr.bracket.title}
        description={tr.bracket.desc}
      />

      {!ready || !sf1 || !sf2 || !fin ? (
        <div className="min-h-[55vh]">
          <p className="text-muted">{tr.hero.loading}</p>
        </div>
      ) : (
        <Reveal>
          <div className="flex flex-col gap-3 md:flex-row md:items-stretch md:gap-0">
            <div className="flex flex-1 flex-col justify-around gap-4">
              <Slot v={sf1} title={tr.bracket.sf1} />
              <Slot v={sf2} title={tr.bracket.sf2} />
            </div>

            <SfConnector sf1Done={sf1.status === "done"} sf2Done={sf2.status === "done"} reduced={reduced} />

            {/* Mobile vertical connector */}
            <div aria-hidden className="flex justify-center md:hidden">
              <span className={`h-6 w-0.5 rounded-full ${sf1.status === "done" || sf2.status === "done" ? "bg-volt" : "bg-line-strong"}`} />
            </div>

            <div className="flex flex-1 flex-col justify-center">
              <Slot v={fin} title={tr.bracket.final} />
            </div>

            <FinalConnector done={fin.status === "done"} reduced={reduced} />

            {/* Mobile vertical connector */}
            <div aria-hidden className="flex justify-center md:hidden">
              <span className={`h-6 w-0.5 rounded-full ${fin.status === "done" ? "bg-volt" : "bg-line-strong"}`} />
            </div>

            <div className="flex flex-1 flex-col justify-center">
              {t.champion ? (
                <motion.div
                  data-champion-reveal="true"
                  className="relative"
                  initial={reduced ? false : { opacity: 0, scale: 0.92, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 280, damping: 24, mass: 0.9 }
                  }
                >
                  {/* Subtle radial volt glow behind champion card */}
                  <div
                    aria-hidden="true"
                    className="hero-spotlight pointer-events-none absolute -inset-x-3 -inset-y-6 -z-10 rounded-[2.5rem] opacity-90 sm:-inset-6"
                  />
                  <Card variant="volt" padding="lg" className="relative rounded-2xl text-center">
                    <motion.div
                      initial={reduced ? false : { scale: 0.78, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 320, damping: 22, delay: 0.1 }
                      }
                    >
                      <TrophyIcon />
                    </motion.div>
                    <p className="eyebrow mt-3 text-volt">
                      {tr.bracket.champion} {digits(SEASON)}
                    </p>
                    <p className="mt-2 text-2xl font-extrabold leading-tight sm:text-3xl">
                      {lang === "en" ? t.champion.en : t.champion.bn}
                    </p>
                    {t.runnerUp && (
                      <p className="mt-2 text-sm text-muted">
                        {tr.bracket.runnerUp}: {lang === "en" ? t.runnerUp.en : t.runnerUp.bn}
                      </p>
                    )}
                  </Card>
                </motion.div>
              ) : (
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="hero-spotlight pointer-events-none absolute -inset-x-3 -inset-y-5 -z-10 rounded-[2rem] opacity-55 sm:-inset-5"
                  />
                  <Card variant="default" padding="md" className="card-lift relative rounded-2xl text-center">
                    <TrophyIcon />
                    <p className="eyebrow mt-2 text-volt">{tr.bracket.champion}</p>
                    <p className="mt-1 text-xl font-bold">—</p>
                    <p className="mt-1 text-xs text-muted">{tr.bracket.championPending}</p>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      )}
    </div>
  );
}
