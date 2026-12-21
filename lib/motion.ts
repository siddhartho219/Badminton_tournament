import type { Transition, ViewportOptions } from "motion/react";

/**
 * Shared Broadcast Dark motion tokens.
 * Animate transform/opacity only; keep durations crisp for court Wi-Fi / mid-range phones.
 */
export const EASE_BROADCAST = [0.22, 1, 0.36, 1] as const;

export const INSTANT_TRANSITION: Transition = {
  duration: 0,
};

export const NAV_SPRING = {
  type: "spring",
  stiffness: 460,
  damping: 36,
  mass: 0.8,
} as const;

export const DIGIT_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 30,
  mass: 0.7,
} as const;

export const ROW_SPRING = {
  type: "spring",
  stiffness: 360,
  damping: 32,
} as const;

export const REVEAL_VIEWPORT: ViewportOptions = {
  once: true,
  margin: "-60px",
};

export function broadcastTransition(reduced: boolean | null, duration = 0.45, delay = 0): Transition {
  if (reduced) return INSTANT_TRANSITION;
  return { duration, delay, ease: EASE_BROADCAST };
}

export function springOrInstant(reduced: boolean | null, spring: Transition): Transition {
  return reduced ? INSTANT_TRANSITION : spring;
}
