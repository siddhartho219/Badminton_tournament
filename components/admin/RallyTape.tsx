"use client";

import { useI18n } from "@/lib/i18n";
import { buildRallyTimeline } from "@/lib/rally-timeline";
import type { Side } from "@/lib/types";

export interface RallyTapeProps {
  events: string;
  firstServer: Side;
  nameA: string;
  nameB: string;
  isManual?: boolean;
}

/**
 * Compact horizontal newest-first rally tape for the Umpire Console.
 * Derived directly from stored `events` + `firstServer` via buildRallyTimeline.
 */
export function RallyTape({ events, firstServer, nameA, nameB, isManual = false }: RallyTapeProps) {
  const { tr, digits } = useI18n();

  if (isManual) {
    return (
      <div className="rounded-2xl border border-line bg-surface px-3.5 py-3 text-xs text-muted">
        {tr.admin.rallyTapeManual}
      </div>
    );
  }

  const steps = buildRallyTimeline(events, firstServer);
  const latestFirst = [...steps].reverse();
  const lastStep = latestFirst[0] ?? null;

  return (
    <section
      aria-label={tr.admin.rallyTapeTitle}
      className="card-specular overflow-hidden rounded-2xl border border-line bg-surface px-3.5 py-3"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-fg">{tr.admin.rallyTapeTitle}</span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <span aria-hidden className="inline-block size-2 rounded-sm bg-volt" />
            <span className="max-w-[7.5rem] truncate">{nameA}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <span aria-hidden className="inline-block size-2 rounded-sm bg-white/70" />
            <span className="max-w-[7.5rem] truncate">{nameB}</span>
          </span>
        </div>
        <span className="font-semibold text-muted tabular-nums">
          {tr.admin.rallyTapeTotal(steps.length)}
        </span>
      </div>

      {lastStep?.penaltyDrop && (
        <div
          aria-live="polite"
          className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-ember-line bg-ember-soft px-3 py-1.5 text-xs font-bold text-ember"
        >
          <span>
            {tr.admin.rallyTapePenalty(lastStep.penaltyDrop === "a" ? nameA : nameB)}
          </span>
          <span className="tabular-nums">#{digits(lastStep.index)}</span>
        </div>
      )}

      {latestFirst.length === 0 ? (
        <p className="py-1 text-xs text-muted">{tr.admin.rallyTapeEmpty}</p>
      ) : (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {latestFirst.map((step, i) => {
            const isNewest = i === 0;
            const tone = step.penaltyDrop
              ? "border-ember bg-ember text-bg"
              : step.winner === "a"
                ? isNewest
                  ? "border-volt bg-volt text-bg ring-2 ring-volt/40"
                  : "border-volt-line/60 bg-volt-soft text-volt"
                : isNewest
                  ? "border-fg/70 bg-fg text-bg ring-2 ring-white/25"
                  : "border-line-strong bg-surface-2 text-fg";

            return (
              <div
                key={step.index}
                title={`#${digits(step.index)} · ${step.winner === "a" ? nameA : nameB} (${step.scoreA}–${step.scoreB})${step.penaltyDrop ? " · 14→13" : ""}`}
                className={`flex shrink-0 flex-col items-center rounded-xl border px-2.5 py-1.5 leading-[1.2] ${tone}`}
              >
                <span className="text-[10px] font-bold opacity-80 tabular-nums">
                  #{digits(step.index)}
                </span>
                <span className="mt-0.5 text-xs font-extrabold tabular-nums">
                  {step.scoreA}–{step.scoreB}
                </span>
                {step.penaltyDrop && (
                  <span className="mt-0.5 text-[10px] font-bold leading-none">
                    {digits(14)}→{digits(13)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
