"use client";

import { useReducedMotion } from "motion/react";
import { useRef } from "react";
import { Reveal } from "@/components/Reveal";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
import { SEASON } from "@/lib/config";
import { bn } from "@/lib/format";
import { buildSeasonTimeline } from "@/lib/seasons";
import { useTournament } from "@/lib/store";

export default function HistoryPage() {
  const { t, ready } = useTournament();
  const reduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);

  const doneCount = ready ? t.views.filter((v) => v.status === "done").length : 0;
  const seasons = buildSeasonTimeline({
    year: SEASON,
    champion: ready ? (t.champion?.bn ?? null) : null,
    runnerUp: ready ? (t.runnerUp?.bn ?? null) : null,
    matchesPlayed: doneCount,
    totalMatches: t.views.length,
  });

  const scrollTrack = (dir: -1 | 1) => {
    trackRef.current?.scrollBy({
      left: dir * 320,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="ইতিহাস"
        title="প্রতি বছরের চ্যাম্পিয়ন"
        description="এই বছরের টুর্নামেন্ট শেষ হলে এখানে জমা থাকবে, আর প্রতি বছর নতুন একটি সারি যোগ হবে।"
        actions={
          <div className="hidden items-center gap-2 sm:flex">
            <Button variant="outline" size="sm" onClick={() => scrollTrack(-1)} aria-label="আগের বছর">
              ←
            </Button>
            <Button variant="outline" size="sm" onClick={() => scrollTrack(1)} aria-label="পরের বছর">
              →
            </Button>
          </div>
        }
      />

      {!ready ? (
        <div className="min-h-[45vh]">
          <p className="text-muted">লোড হচ্ছে…</p>
        </div>
      ) : (
        <Reveal>
        <div
          ref={trackRef}
          aria-label="মৌসুমের টাইমলাইন"
          className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 pt-2"
        >
          {seasons.map((s) => {
            const isComing = s.status === "coming";
            const isDone = s.status === "done";
            return (
              <div
                key={s.year}
                data-season-card={s.year}
                className="relative w-[min(82vw,330px)] shrink-0 snap-start pt-6"
              >
                {/* Horizontal timeline rail & year node */}
                <span aria-hidden className="absolute inset-x-0 top-[11px] h-px bg-line-strong" />
                <span
                  aria-hidden
                  className={`absolute left-5 top-[6px] size-3 rounded-full border-2 border-bg ${
                    isComing ? "bg-line-strong" : "bg-volt"
                  }`}
                />

                <Card
                  variant={isComing ? "dashed" : isDone ? "volt" : "default"}
                  padding="lg"
                  className="flex h-full min-h-[210px] flex-col rounded-2xl"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className={`num text-5xl ${isComing ? "text-muted" : "text-volt"}`}>{s.year}</p>
                    <Badge variant="status" status={isComing ? "scheduled" : isDone ? "done" : "live"}>
                      {isComing ? "আসছে" : isDone ? "শেষ" : "চলমান"}
                    </Badge>
                  </div>

                  <div className="mt-5 flex-1">
                    {isComing ? (
                      <p className="text-muted">পরের বছর… আগামী মৌসুমের জন্য খালি।</p>
                    ) : s.champion ? (
                      <>
                        <p className="text-xs font-semibold text-volt">চ্যাম্পিয়ন</p>
                        <p className="mt-1 text-2xl font-extrabold leading-snug">{s.champion}</p>
                        {s.runnerUp && <p className="mt-2 text-sm text-muted">রানার্স-আপ: {s.runnerUp}</p>}
                      </>
                    ) : (
                      <p className="text-muted">চ্যাম্পিয়ন এখনো ঠিক হয়নি।</p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
                    <span>
                      {isComing
                        ? "খালি স্লট"
                        : `${bn(s.matchesPlayed)}/${bn(s.totalMatches)} ম্যাচ শেষ`}
                    </span>
                    <span>{s.path}</span>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
          <p className="mt-1 text-xs text-muted sm:hidden">ডানে স্ক্রল করে পরের বছর দেখুন →</p>
        </Reveal>
      )}
    </div>
  );
}
