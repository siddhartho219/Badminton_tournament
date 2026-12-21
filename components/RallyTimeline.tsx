"use client";

import { motion, useReducedMotion } from "motion/react";
import { Badge, Card, Section } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { broadcastTransition } from "@/lib/motion";
import { buildRallyTimeline } from "@/lib/rally-timeline";
import type { MatchView } from "@/lib/tournament";

/**
 * Displays the derived rally-by-rally timeline from `events` and `firstServer`.
 * Never stores derived data; renders an honest empty state for manual/unstarted matches.
 */
export function RallyTimeline({ v }: { v: MatchView }) {
  const reduced = useReducedMotion();
  const { tr, digits, teamText } = useI18n();
  const nameA = teamText(v.teamA, v.placeholderA, v.def, "a");
  const nameB = teamText(v.teamB, v.placeholderB, v.def, "b");

  if (v.state.manual) {
    return (
      <Card padding="md" className="rounded-2xl">
        <Section title={tr.rally.title} rule>
          <p className="text-sm text-muted">{tr.rally.manualNote}</p>
        </Section>
      </Card>
    );
  }

  const steps = buildRallyTimeline(v.state.events, v.state.firstServer);

  if (steps.length === 0) {
    return (
      <Card padding="md" className="rounded-2xl">
        <Section title={tr.rally.title} rule>
          <p className="text-sm text-muted">{tr.rally.empty}</p>
        </Section>
      </Card>
    );
  }

  // Show newest rally first in the list so live spectators immediately see the latest point.
  const latestFirst = [...steps].reverse();

  return (
    <Card padding="md" className="rounded-2xl">
      <Section
        title={tr.rally.title}
        rule
        meta={
          <span className="text-xs tabular-nums text-muted">
            {tr.rally.total(steps.length)}
          </span>
        }
      >
        {/* Momentum strip: A (volt) vs B (muted/fg), penalty drops highlighted in ember */}
        <div className="space-y-2 border-b border-line pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="inline-block size-2.5 rounded-sm bg-volt" />
              <span>{nameA}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span>{nameB}</span>
              <span aria-hidden className="inline-block size-2.5 rounded-sm bg-white/35" />
            </span>
          </div>
          <div
            className="flex flex-wrap gap-1.5"
            aria-label={tr.rally.sequenceLabel}
          >
            {steps.map((s) => (
              <motion.span
                key={s.index}
                initial={reduced ? false : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={broadcastTransition(reduced, 0.24)}
                title={tr.rally.rallyTitle(
                  s.index,
                  s.winner === "a" ? nameA : nameB,
                  s.scoreA,
                  s.scoreB,
                  Boolean(s.penaltyDrop),
                )}
                className={`inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-md px-1 text-[10px] font-bold leading-none tabular-nums ${
                  s.penaltyDrop
                    ? "bg-ember text-bg"
                    : s.winner === "a"
                      ? "bg-volt text-bg"
                      : "bg-white/20 text-fg"
                }`}
              >
                {digits(s.index)}
              </motion.span>
            ))}
          </div>
        </div>

        {/* Detailed list (newest first) */}
        <ol className="max-h-[360px] divide-y divide-line overflow-y-auto pr-1">
          {latestFirst.map((s) => {
            const winnerName = s.winner === "a" ? nameA : nameB;
            const serverName = s.server === "a" ? nameA : nameB;
            return (
              <motion.li
                key={s.index}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={broadcastTransition(reduced, 0.24)}
                className="flex items-center gap-3 py-2.5 text-sm"
              >
                <span className="w-8 shrink-0 text-xs font-semibold tabular-nums text-muted">
                  #{digits(s.index)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    <span className={s.winner === "a" ? "text-volt" : "text-fg"}>{winnerName}</span>
                  </p>
                  <p className="truncate text-xs text-muted">
                    {tr.rally.serve}: {serverName}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {s.penaltyDrop && (
                    <Badge variant="status" status="tie">
                      {tr.rally.penaltyDrop}
                    </Badge>
                  )}
                  {s.winningPoint && (
                    <Badge variant="status" status="winner">
                      {tr.rally.win}
                    </Badge>
                  )}
                  <span className="num text-xl">
                    {s.scoreA}–{s.scoreB}
                  </span>
                </div>
              </motion.li>
            );
          })}
        </ol>
      </Section>
    </Card>
  );
}
