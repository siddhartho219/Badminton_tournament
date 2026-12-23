"use client";

import type { PushMilestone } from "@/lib/push";

export type PushAlertState =
  | { status: "idle" }
  | { status: "sending"; milestone: PushMilestone }
  | { status: "sent"; milestone: PushMilestone }
  | { status: "error"; milestone: PushMilestone };

/**
 * Distinct concise Bengali labels for push milestones.
 * Deliberately avoids duplicating exact scoreboard callout words ("গেম বল" / "হোপ বল")
 * so accessibility queries and E2E strict-mode text checks stay unambiguous.
 */
const MILESTONE_LABEL: Record<PushMilestone, string> = {
  start: "ম্যাচ শুরু",
  hope: "১৩ পয়েন্ট",
  gameBall: "১৪ পয়েন্ট",
  final: "ম্যাচ শেষ",
};

export interface PushStatusPillProps {
  state: PushAlertState;
  configured: boolean;
}

/** Non-blocking indicator showing the latest Web Push milestone delivery status. */
export function PushStatusPill({ state, configured }: PushStatusPillProps) {
  if (!configured) {
    return (
      <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
        <span aria-hidden className="inline-block size-1.5 rounded-full bg-muted/70" />
        পুশ বন্ধ (লোকাল)
      </span>
    );
  }

  if (state.status === "idle") {
    return (
      <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
        <span aria-hidden className="inline-block size-1.5 rounded-full bg-volt/70" />
        পুশ অ্যালার্ট প্রস্তুত
      </span>
    );
  }

  const label = MILESTONE_LABEL[state.milestone];

  if (state.status === "sending") {
    return (
      <span
        aria-live="polite"
        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-line-strong bg-surface-2 px-3 py-1 text-xs font-semibold text-fg"
      >
        <span aria-hidden className="inline-block size-1.5 rounded-full bg-fg/80" />
        পুশ যাচ্ছে: {label}…
      </span>
    );
  }

  if (state.status === "sent") {
    return (
      <span
        aria-live="polite"
        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-volt-line/60 bg-volt-soft px-3 py-1 text-xs font-semibold text-volt"
      >
        <span aria-hidden className="inline-block size-1.5 rounded-full bg-volt" />
        পুশ গেছে: {label}
      </span>
    );
  }

  return (
    <span
      aria-live="polite"
      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-ember-line bg-ember-soft px-3 py-1 text-xs font-semibold text-ember"
    >
      <span aria-hidden className="inline-block size-1.5 rounded-full bg-ember" />
      পুশ যায়নি: {label}
    </span>
  );
}
