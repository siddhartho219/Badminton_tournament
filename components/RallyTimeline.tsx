"use client";

import { motion, useReducedMotion } from "motion/react";
import { Badge, Card, Section } from "@/components/ui";
import { bn, teamName } from "@/lib/format";
import { broadcastTransition } from "@/lib/motion";
import { buildRallyTimeline } from "@/lib/rally-timeline";
import type { MatchView } from "@/lib/tournament";

/**
 * Displays the derived rally-by-rally timeline from `events` and `firstServer`.
 * Never stores derived data; renders an honest empty state for manual/unstarted matches.
 */
export function RallyTimeline({ v }: { v: MatchView }) {
  const reduced = useReducedMotion();
  const nameA = teamName(v.teamA, v.placeholderA);
  const nameB = teamName(v.teamB, v.placeholderB);

  if (v.state.manual) {
    return (
      <Card padding="md" className="rounded-2xl">
        <Section title="র‍্যালি বিবরণ" rule>
          <p className="text-sm text-muted">
            এই ম্যাচের চূড়ান্ত স্কোর হাতে লেখা হয়েছে; র‍্যালি-ভিত্তিক বিবরণ নেই।
          </p>
        </Section>
      </Card>
    );
  }

  const steps = buildRallyTimeline(v.state.events, v.state.firstServer);

  if (steps.length === 0) {
    return (
      <Card padding="md" className="rounded-2xl">
        <Section title="র‍্যালি বিবরণ" rule>
          <p className="text-sm text-muted">
            ম্যাচ শুরু হলে প্রতিটি র‍্যালির বিবরণ এখানে দেখা যাবে।
          </p>
        </Section>
      </Card>
    );
  }

  // Show newest rally first in the list so live spectators immediately see the latest point.
  const latestFirst = [...steps].reverse();

  return (
    <Card padding="md" className="rounded-2xl">
      <Section
        title="র‍্যালি বিবরণ"
        rule
        meta={
          <span className="text-xs text-muted">
            মোট {bn(steps.length)} র‍্যালি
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
            aria-label="র‍্যালির ধারাবাহিকতা"
          >
            {steps.map((s) => (
              <motion.span
                key={s.index}
                initial={reduced ? false : { opacity: 0, scale: 0.78 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={broadcastTransition(reduced, 0.22)}
                title={`র‍্যালি ${bn(s.index)}: ${s.winner === "a" ? nameA : nameB} (${s.scoreA}–${s.scoreB})${s.penaltyDrop ? " · ১৪→১৩" : ""}`}
                className={`inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-md px-1 text-[10px] font-bold leading-none tabular-nums ${
                  s.penaltyDrop
                    ? "bg-ember text-bg"
                    : s.winner === "a"
                      ? "bg-volt text-bg"
                      : "bg-white/20 text-fg"
                }`}
              >
                {bn(s.index)}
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
                  #{bn(s.index)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    <span className={s.winner === "a" ? "text-volt" : "text-fg"}>{winnerName}</span>
                  </p>
                  <p className="truncate text-xs text-muted">সার্ভ: {serverName}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {s.penaltyDrop && (
                    <Badge variant="status" status="tie">
                      ১৪→১৩
                    </Badge>
                  )}
                  {s.winningPoint && (
                    <Badge variant="status" status="winner">
                      জয়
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
