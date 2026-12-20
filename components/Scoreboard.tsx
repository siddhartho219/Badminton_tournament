"use client";

import { AnimatePresence, motion } from "motion/react";
import { LABELS } from "@/lib/config";
import { teamName } from "@/lib/format";
import type { MatchView } from "@/lib/tournament";
import type { Side } from "@/lib/types";

function Digits({ value }: { value: number }) {
  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="inline-block"
          initial={{ y: "65%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-65%", opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Scoreboard({ v, compact = false }: { v: MatchView; compact?: boolean }) {
  const sides: Side[] = ["a", "b"];
  const label = v.callout ? (v.callout.kind === "gameBall" ? LABELS.gameBall.bn : LABELS.hope.bn) : null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      {sides.map((s) => {
        const name = s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB);
        const isWinner = v.winner === s;
        const flagged = v.callout?.sides.includes(s);
        return (
          <div
            key={s}
            className={`relative flex flex-col items-center rounded-2xl px-3 pb-5 pt-4 text-center ${
              isWinner ? "bg-volt/10 ring-1 ring-volt" : "bg-surface-2"
            }`}
          >
            <p className="min-h-[3.2rem] text-base font-semibold leading-snug sm:text-lg">{name}</p>
            <p className={`num ${compact ? "text-7xl" : "text-[6.5rem] sm:text-[9rem]"} ${isWinner ? "text-volt" : ""}`}>
              <Digits value={v.score[s]} />
            </p>
            <div className="mt-3 flex min-h-6 flex-wrap items-center justify-center gap-2 text-xs">
              {v.server === s && (
                <span className="flex items-center gap-1 text-muted">
                  <span className="pulse inline-block size-2.5 rounded-full bg-volt" /> সার্ভ
                </span>
              )}
              {flagged && label && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`rounded-full px-2.5 py-0.5 font-bold ${
                    v.callout?.kind === "gameBall" ? "bg-ember text-bg" : "bg-white/15"
                  }`}
                >
                  {label}
                </motion.span>
              )}
              {isWinner && <span className="rounded-full bg-volt px-2.5 py-0.5 font-bold text-bg">বিজয়ী</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
