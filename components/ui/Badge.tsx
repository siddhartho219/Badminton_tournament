import type { ReactNode } from "react";

export type BadgeStatus = "live" | "done" | "scheduled" | "tie" | "hope" | "gameBall" | "winner";

const STATUS_CLASSES: Record<BadgeStatus, string> = {
  live: "bg-volt text-bg",
  done: "border border-line bg-surface-2 text-muted",
  scheduled: "border border-line bg-transparent text-muted",
  tie: "bg-ember text-bg",
  hope: "border border-line-strong bg-white/15 text-fg",
  gameBall: "bg-ember text-bg",
  winner: "bg-volt text-bg",
};

export interface BadgeProps {
  variant?: "neutral" | "group" | "day" | "status";
  /** Used with variant="status". */
  status?: BadgeStatus;
  /** Used with variant="day" (pass DAYS[].accent from lib/config.ts). */
  accent?: string;
  /** Optional single pulse ring for live indicators. */
  pulse?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Compact status/group/day chip.
 * Never uses uppercase or letter-spacing so Bengali conjuncts stay intact.
 */
export function Badge({
  variant = "neutral",
  status = "done",
  accent,
  pulse = false,
  className = "",
  children,
}: BadgeProps) {
  const base =
    "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold leading-normal";

  let tone = "border border-line bg-white/[0.06] text-fg";
  if (variant === "group") {
    tone = "border border-line-strong bg-surface-2 text-fg";
  } else if (variant === "day") {
    tone = "text-bg";
  } else if (variant === "status") {
    tone = STATUS_CLASSES[status];
  }

  return (
    <span
      className={`${base} ${tone} ${pulse ? "pulse" : ""} ${className}`.trim()}
      style={variant === "day" ? { background: accent ?? "var(--color-fg)" } : undefined}
    >
      {children}
    </span>
  );
}
