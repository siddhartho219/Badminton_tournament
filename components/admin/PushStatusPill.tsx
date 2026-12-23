"use client";

import { useI18n } from "@/lib/i18n";
import type { PushMilestone } from "@/lib/push";

export type PushAlertState =
  | { status: "idle" }
  | { status: "sending"; milestone: PushMilestone }
  | { status: "sent"; milestone: PushMilestone }
  | { status: "error"; milestone: PushMilestone };

export interface PushStatusPillProps {
  state: PushAlertState;
  configured: boolean;
}

/** Non-blocking indicator showing the latest Web Push milestone delivery status. */
export function PushStatusPill({ state, configured }: PushStatusPillProps) {
  const { tr } = useI18n();

  if (!configured) {
    return (
      <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
        <span aria-hidden className="inline-block size-1.5 rounded-full bg-muted/70" />
        {tr.admin.pushLocalOff}
      </span>
    );
  }

  if (state.status === "idle") {
    return (
      <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
        <span aria-hidden className="inline-block size-1.5 rounded-full bg-volt/70" />
        {tr.admin.pushReady}
      </span>
    );
  }

  const labelMap: Record<PushMilestone, string> = {
    start: tr.admin.pushMilestoneStart,
    hope: tr.admin.pushMilestoneHope,
    gameBall: tr.admin.pushMilestoneGameBall,
    final: tr.admin.pushMilestoneFinal,
  };
  const label = labelMap[state.milestone];

  if (state.status === "sending") {
    return (
      <span
        aria-live="polite"
        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-line-strong bg-surface-2 px-3 py-1 text-xs font-semibold text-fg"
      >
        <span aria-hidden className="inline-block size-1.5 rounded-full bg-fg/80" />
        {tr.admin.pushSending(label)}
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
        {tr.admin.pushSent(label)}
      </span>
    );
  }

  return (
    <span
      aria-live="polite"
      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-ember-line bg-ember-soft px-3 py-1 text-xs font-semibold text-ember"
    >
      <span aria-hidden className="inline-block size-1.5 rounded-full bg-ember" />
      {tr.admin.pushError(label)}
    </span>
  );
}
