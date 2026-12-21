"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DIGIT_SPRING } from "@/components/Skeleton";
import { bn, parts } from "@/lib/format";
import { useNow } from "@/lib/useNow";

const LABELS = ["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"] as const;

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

export function Countdown({ to }: { to: number }) {
  const now = useNow();
  const reduced = useReducedMotion();

  // Reserve exact height before hydration so there is zero layout shift.
  if (now === null) {
    return (
      <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3" aria-hidden>
        {LABELS.map((label) => (
          <div
            key={label}
            className="min-w-0 rounded-2xl border border-hairline bg-surface-2/85 px-1.5 py-2.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:px-3 sm:py-3"
          >
            <div className="tabular-nums text-2xl font-bold leading-[1.15] text-muted sm:text-3xl">০০</div>
            <div className="mt-1 text-xs leading-[1.3] text-muted">{label}</div>
          </div>
        ))}
      </div>
    );
  }

  if (now >= to) return <p className="text-lg font-semibold leading-[1.35] text-volt">শুরুর সময় হয়ে গেছে</p>;

  const p = parts(to - now);
  const cells: [number, string][] = [
    [p.d, LABELS[0]],
    [p.h, LABELS[1]],
    [p.m, LABELS[2]],
    [p.s, LABELS[3]],
  ];

  return (
    <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3" aria-label="শুরুর কাউন্টডাউন">
      {cells.map(([n, label]) => {
        const display = bn(String(n).padStart(2, "0"));
        return (
          <div
            key={label}
            className="min-w-0 rounded-2xl border border-hairline bg-surface-2/85 px-1.5 py-2.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:px-3 sm:py-3"
          >
            <CountdownDigit value={display} reduced={reduced} />
            <div className="mt-1 text-xs leading-[1.3] text-muted">{label}</div>
          </div>
        );
      })}
    </div>
  );
}
