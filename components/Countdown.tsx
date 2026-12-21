"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { parts } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { broadcastTransition, DIGIT_SPRING } from "@/lib/motion";
import { useNow } from "@/lib/useNow";

function CountdownDigit({ value, reduced }: { value: string; reduced: boolean | null }) {
  if (reduced) {
    return (
      <div className="tabular-nums text-2xl font-bold leading-[1.15] text-fg sm:text-3xl">
        {value}
      </div>
    );
  }

  return (
    <div className="relative h-[1.15em] overflow-hidden text-2xl font-bold leading-[1.15] text-fg sm:text-3xl">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="inline-block tabular-nums leading-[1.15]"
          initial={{ y: "65%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-65%", opacity: 0 }}
          transition={DIGIT_SPRING}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

export function Countdown({ to }: { to: number | null }) {
  const now = useNow();
  const reduced = useReducedMotion();
  const { tr, digits } = useI18n();
  const labels = tr.hero.countdown;

  if (to === null || !Number.isFinite(to)) {
    return (
      <span className="inline-flex items-center rounded-full border border-volt-line/40 bg-volt-soft px-4 py-1.5 text-sm font-bold text-volt">
        {tr.status.tbdFull}
      </span>
    );
  }

  // Reserve exact height before hydration so there is zero layout shift.
  if (now === null) {
    return (
      <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3" aria-hidden>
        {labels.map((label) => (
          <div
            key={label}
            className="min-w-0 rounded-2xl border border-hairline bg-surface-2/85 px-1.5 py-2.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:px-3 sm:py-3"
          >
            <div className="tabular-nums text-2xl font-bold leading-[1.15] text-muted sm:text-3xl">
              {digits("00")}
            </div>
            <div className="mt-1 text-xs leading-[1.3] text-muted">{label}</div>
          </div>
        ))}
      </div>
    );
  }

  if (now >= to) return <p className="text-lg font-semibold leading-[1.35] text-volt">{tr.hero.started}</p>;

  const p = parts(to - now);
  const cells: [number, string][] = [
    [p.d, labels[0]],
    [p.h, labels[1]],
    [p.m, labels[2]],
    [p.s, labels[3]],
  ];

  return (
    <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3" aria-label={tr.hero.countdownLabel}>
      {cells.map(([n, label], i) => {
        const display = digits(String(n).padStart(2, "0"));
        return (
          <motion.div
            key={label}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={broadcastTransition(reduced, 0.35, i * 0.04)}
            className="min-w-0 rounded-2xl border border-hairline bg-surface-2/85 px-1.5 py-2.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:px-3 sm:py-3"
          >
            <CountdownDigit value={display} reduced={reduced} />
            <div className="mt-1 text-xs leading-[1.3] text-muted">{label}</div>
          </motion.div>
        );
      })}
    </div>
  );
}
