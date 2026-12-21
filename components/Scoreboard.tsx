"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui";
import { LABELS } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { broadcastTransition, DIGIT_SPRING, NAV_SPRING, springOrInstant } from "@/lib/motion";
import type { MatchView } from "@/lib/tournament";
import type { Side } from "@/lib/types";

function Digits({ value, reduced }: { value: number; reduced: boolean | null }) {
  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="inline-block tabular-nums"
          initial={reduced ? false : { y: "65%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? undefined : { y: "-65%", opacity: 0 }}
          transition={reduced ? { duration: 0 } : DIGIT_SPRING}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Scoreboard({
  v,
  compact = false,
  hero = false,
}: {
  v: MatchView;
  compact?: boolean;
  hero?: boolean;
}) {
  const reduced = useReducedMotion();
  const { tr, lang, teamText } = useI18n();
  const sides: Side[] = ["a", "b"];
  const label = v.callout
    ? v.callout.kind === "gameBall"
      ? (lang === "en" ? LABELS.gameBall.en : LABELS.gameBall.bn)
      : (lang === "en" ? LABELS.hope.en : LABELS.hope.bn)
    : null;
  const numSize = compact
    ? "text-7xl"
    : hero
      ? "text-[7rem] sm:text-[11rem] md:text-[12.5rem]"
      : "text-[6.5rem] sm:text-[9rem]";

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5" aria-live="polite" aria-atomic="true">
      {sides.map((s) => {
        const name = teamText(
          s === "a" ? v.teamA : v.teamB,
          s === "a" ? v.placeholderA : v.placeholderB,
          v.def,
          s,
        );
        const isWinner = v.winner === s;
        const isServing = v.server === s;
        const flagged = Boolean(v.callout?.sides.includes(s));
        const isGameBall = flagged && v.callout?.kind === "gameBall";
        const isHopeBall = flagged && v.callout?.kind === "hope";
        return (
          <div
            key={s}
            data-serving={isServing ? "true" : undefined}
            data-callout={isGameBall ? "gameBall" : isHopeBall ? "hope" : undefined}
            className={`relative flex flex-col items-center rounded-2xl border px-3 pb-6 pt-5 text-center transition-colors ${
              isWinner
                ? "border-volt-line bg-volt-soft"
                : isGameBall
                  ? "border-ember-line bg-ember-soft"
                  : isHopeBall
                    ? "border-volt-line/60 bg-surface-2"
                    : isServing
                      ? "border-line-strong bg-surface-2"
                      : "border-line bg-surface-2"
            }`}
          >
            {/* Restrained compositor-only opacity border pulse on Hope (13) / Game ball (14) */}
            {(isGameBall || isHopeBall) && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 rounded-2xl border-2 ${
                  reduced ? "opacity-75" : "callout-pulse"
                } ${isGameBall ? "border-ember" : "border-volt"}`}
              />
            )}

            <p
              className={`min-h-[3.2rem] leading-snug ${
                hero ? "text-lg font-extrabold sm:text-2xl" : "text-base font-semibold sm:text-lg"
              }`}
            >
              {name}
            </p>
            <p className={`num mt-1 ${numSize} ${isWinner ? "text-volt" : ""}`}>
              <Digits value={v.score[s]} reduced={reduced} />
            </p>
            <div className="mt-4 flex min-h-7 flex-wrap items-center justify-center gap-2 text-xs sm:text-sm">
              {isServing && (
                <motion.span
                  layoutId="serve-indicator"
                  transition={springOrInstant(reduced, NAV_SPRING)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-volt-line bg-volt-soft px-2.5 py-0.5 font-semibold text-volt"
                >
                  <span aria-hidden className="pulse inline-block size-2 rounded-full bg-volt" />
                  <span>{tr.matchPage.serve}</span>
                </motion.span>
              )}
              {flagged && label && v.callout && (
                <motion.span
                  initial={reduced ? false : { scale: 0.9, opacity: 0, y: 4 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={broadcastTransition(reduced, 0.25)}
                >
                  <Badge variant="status" status={v.callout.kind === "gameBall" ? "gameBall" : "hope"}>
                    {label}
                  </Badge>
                </motion.span>
              )}
              {isWinner && (
                <motion.span
                  initial={reduced ? false : { scale: 0.9, opacity: 0, y: 4 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={broadcastTransition(reduced, 0.3)}
                >
                  <Badge variant="status" status="winner">
                    {tr.matchPage.winner}
                  </Badge>
                </motion.span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
