"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui";
import { LABELS } from "@/lib/config";
import { teamName } from "@/lib/format";
import { broadcastTransition, DIGIT_SPRING } from "@/lib/motion";
import type { MatchView } from "@/lib/tournament";
import type { Side } from "@/lib/types";

function Digits({ value, reduced }: { value: number; reduced: boolean | null }) {
  if (reduced) {
    return <span className="inline-block tabular-nums">{value}</span>;
  }

  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="inline-block tabular-nums"
          initial={{ y: "65%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-65%", opacity: 0 }}
          transition={DIGIT_SPRING}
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
  const sides: Side[] = ["a", "b"];
  const label = v.callout ? (v.callout.kind === "gameBall" ? LABELS.gameBall.bn : LABELS.hope.bn) : null;
  const numSize = compact
    ? "text-7xl"
    : hero
      ? "text-[7rem] sm:text-[11rem] md:text-[12.5rem]"
      : "text-[6.5rem] sm:text-[9rem]";

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5" aria-live="polite" aria-atomic="true">
      {sides.map((s) => {
        const name = s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB);
        const isWinner = v.winner === s;
        const isServing = v.server === s;
        const flagged = v.callout?.sides.includes(s);
        return (
          <div
            key={s}
            className={`relative flex flex-col items-center rounded-2xl border px-3 pb-6 pt-5 text-center transition-colors ${
              isWinner
                ? "border-volt-line bg-volt-soft"
                : flagged && v.callout?.kind === "gameBall"
                  ? "border-ember-line bg-ember-soft"
                  : isServing
                    ? "border-line-strong bg-surface-2"
                    : "border-line bg-surface-2"
            }`}
          >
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
              <AnimatePresence mode="popLayout" initial={false}>
                {isServing && (
                  <motion.span
                    key="serve"
                    initial={reduced ? false : { opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.92 }}
                    transition={broadcastTransition(reduced, 0.22)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-volt-line bg-volt-soft px-2.5 py-0.5 font-semibold text-volt"
                  >
                    <span aria-hidden className="pulse inline-block size-2 rounded-full bg-volt" /> সার্ভ
                  </motion.span>
                )}
              </AnimatePresence>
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
                    বিজয়ী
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
