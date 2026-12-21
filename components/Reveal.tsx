"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { EASE_BROADCAST, REVEAL_VIEWPORT } from "@/lib/motion";

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={REVEAL_VIEWPORT}
      transition={reduced ? { duration: 0 } : { duration: 0.48, delay, ease: EASE_BROADCAST }}
    >
      {children}
    </motion.div>
  );
}

/** Reveals a heading word by word. Never split Bengali per character: it breaks conjuncts. */
export function WordReveal({ text, className }: { text: string; className?: string }) {
  const reduced = useReducedMotion();

  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <motion.span
          key={i}
          className="mr-[0.25em] inline-block"
          initial={reduced ? false : { opacity: 0, y: "0.5em" }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.55, delay: 0.07 * i, ease: EASE_BROADCAST }}
        >
          {w}
        </motion.span>
      ))}
    </span>
  );
}
