"use client";

import { AnimatePresence, motion } from "motion/react";
import { Badge } from "@/components/ui";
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

export function Scoreboard({
  v,
  compact = false,
  hero = false,
}: {
  v: MatchView;
  compact?: boolean;
  hero?: boolean;
}) {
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
        const isDone = v.status === "done";
        const isMutedSide = isDone && !isWinner;
        const flagged = v.callout?.sides.includes(s);
        const tileTone = isWinner
          ? "card-specular card-specular-live bg-volt-soft"
          : flagged && v.callout?.kind === "gameBall"
            ? "card-specular card-specular-ember bg-ember-soft"
            : isServing && v.status === "live"
              ? "card-specular card-specular-live bg-surface-2"
              : v.status === "live"
                ? "card-specular bg-surface-2"
                : isMutedSide
                  ? "card-specular card-specular-muted bg-surface/65"
                  : "card-specular bg-surface";
        return (
          <div
            key={s}
            className={`relative flex flex-col items-center overflow-hidden rounded-2xl border px-3 pb-6 pt-5 text-center transition-colors ${tileTone}`}
          >
            <p
              className={`min-h-[3.2rem] leading-snug ${
                hero ? "text-lg font-extrabold sm:text-2xl" : "text-base font-semibold sm:text-lg"
              } ${isMutedSide ? "text-muted" : ""}`}
            >
              {name}
            </p>
            <p className={`num mt-1 ${numSize} ${isWinner ? "text-volt" : isMutedSide ? "text-muted" : ""}`}>
              <Digits value={v.score[s]} />
            </p>
            <div className="mt-4 flex min-h-7 flex-wrap items-center justify-center gap-2 text-xs sm:text-sm">
              {isServing && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-volt-line bg-volt-soft px-2.5 py-0.5 font-semibold text-volt">
                  <span aria-hidden className="pulse inline-block size-2 rounded-full bg-volt" /> সার্ভ
                </span>
              )}
              {flagged && label && v.callout && (
                <motion.span
                  initial={{ scale: 0.9, opacity: 0, y: 4 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Badge variant="status" status={v.callout.kind === "gameBall" ? "gameBall" : "hope"}>
                    {label}
                  </Badge>
                </motion.span>
              )}
              {isWinner && (
                <Badge variant="status" status="winner">
                  বিজয়ী
                </Badge>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
