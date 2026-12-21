import type { ReactNode } from "react";

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  /** Use Barlow Condensed tabular numerals (.num) for Latin scoreboard digits. */
  numeric?: boolean;
  tone?: "default" | "volt" | "muted";
  align?: "left" | "center" | "right";
  className?: string;
}

const TONE_CLASSES = {
  default: "text-fg",
  volt: "text-volt",
  muted: "text-muted",
} as const;

const ALIGN_CLASSES = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

/** Compact broadcast readout pairing a crisp value with its Bengali label. */
export function Stat({
  label,
  value,
  numeric = false,
  tone = "default",
  align = "center",
  className = "",
}: StatProps) {
  return (
    <div className={`${ALIGN_CLASSES[align]} ${className}`.trim()}>
      <div className={`${numeric ? "num text-3xl" : "tabular-nums text-2xl font-bold leading-[1.15] sm:text-3xl"} ${TONE_CLASSES[tone]}`}>
        {value}
      </div>
      <div className="mt-1.5 text-xs text-muted">{label}</div>
    </div>
  );
}
