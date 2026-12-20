"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Stat } from "@/components/ui";
import { bn, parts } from "@/lib/format";
import { useNow } from "@/lib/useNow";

const COUNT_UP_MS = 650;
const LABELS = ["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"] as const;

export function Countdown({ to }: { to: number }) {
  const now = useNow();
  const reduced = useReducedMotion();
  const [introProgress, setIntroProgress] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (now === null || reduced || startedRef.current) return;
    startedRef.current = true;
    const start = performance.now();
    let raf = 0;

    const frame = (ts: number) => {
      const raw = Math.min(1, (ts - start) / COUNT_UP_MS);
      const eased = 1 - Math.pow(1 - raw, 3);
      setIntroProgress(eased);
      if (raw < 1) {
        raf = requestAnimationFrame(frame);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [now, reduced]);

  // Reserve exact height before hydration so there is zero layout shift.
  if (now === null) {
    return (
      <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3" aria-hidden>
        {LABELS.map((label) => (
          <div
            key={label}
            className="min-w-[4.1rem] rounded-2xl border border-line bg-surface-2 px-2 py-2.5 sm:px-3"
          >
            <Stat value="০০" label={label} tone="muted" />
          </div>
        ))}
      </div>
    );
  }

  if (now >= to) return <p className="text-lg font-semibold text-volt">শুরুর সময় হয়ে গেছে</p>;

  const p = parts(to - now);
  const factor = reduced ? 1 : introProgress;
  const cells: [number, string][] = [
    [Math.round(p.d * factor), LABELS[0]],
    [Math.round(p.h * factor), LABELS[1]],
    [Math.round(p.m * factor), LABELS[2]],
    [Math.round(p.s * factor), LABELS[3]],
  ];

  return (
    <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3" aria-label="শুরুর কাউন্টডাউন">
      {cells.map(([n, label]) => (
        <div
          key={label}
          className="min-w-[4.1rem] rounded-2xl border border-line bg-surface-2 px-2 py-2.5 sm:px-3"
        >
          <Stat value={bn(String(n).padStart(2, "0"))} label={label} />
        </div>
      ))}
    </div>
  );
}
