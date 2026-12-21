"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, PageHeader } from "@/components/ui";
import { SEASON } from "@/lib/config";
import { bn, teamName } from "@/lib/format";
import { useTournament } from "@/lib/store";
import type { MatchView } from "@/lib/tournament";

function TrophyIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true" className="mx-auto text-volt">
      <path
        d="M8 5h12v5a6 6 0 0 1-12 0V5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path d="M8 7H5a2 2 0 0 0 2 5h1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M20 7h3a2 2 0 0 1-2 5h-1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 16v4M10 23h8M11 20h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Slot({ v, title }: { v: MatchView; title: string }) {
  const isDone = v.status === "done";
  return (
    <Link href={`/match/${v.def.id}`} className="group block">
      <Card
        padding="sm"
        className={`rounded-2xl transition group-hover:border-line-strong group-hover:bg-surface-2 ${
          isDone ? "border-volt-line" : ""
        }`}
      >
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-line pb-2">
          <p className="text-xs font-semibold text-muted">{title}</p>
          {v.status === "live" && (
            <Badge variant="status" status="live">
              লাইভ
            </Badge>
          )}
          {isDone && (
            <Badge variant="status" status="done">
              শেষ
            </Badge>
          )}
        </div>
        {(["a", "b"] as const).map((s) => {
          const name = s === "a" ? teamName(v.teamA, v.placeholderA) : teamName(v.teamB, v.placeholderB);
          const known = s === "a" ? v.teamA : v.teamB;
          const isWinner = v.winner === s;
          return (
            <div
              key={s}
              data-winner-row={isWinner ? "true" : undefined}
              className={`flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 ${
                isWinner ? "bg-volt-soft" : ""
              }`}
            >
              <span className={`flex items-center gap-2 ${isWinner ? "font-bold text-volt" : known ? "font-medium" : "text-muted"}`}>
                {isWinner && <span aria-hidden className="inline-block size-1.5 shrink-0 rounded-full bg-volt" />}
                <span>{name}</span>
              </span>
              {v.status !== "scheduled" && <span className={`num text-xl ${isWinner ? "text-volt" : ""}`}>{v.score[s]}</span>}
            </div>
          );
        })}
      </Card>
    </Link>
  );
}

/** Draw-in connector from SF1 & SF2 into the Final, highlighting completed winner paths in volt. */
function SfConnector({ sf1Done, sf2Done, reduced }: { sf1Done: boolean; sf2Done: boolean; reduced: boolean }) {
  const paths = [
    { id: "sf1", d: "M0 25 H50 V50 H100", won: sf1Done },
    { id: "sf2", d: "M0 75 H50 V50 H100", won: sf2Done },
  ];

  return (
    <div aria-hidden className="relative hidden w-16 shrink-0 md:block">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        {paths.map((p) => (
          <motion.path
            key={`${p.id}-base`}
            d={p.d}
            stroke="var(--color-line-strong)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: reduced ? 1 : 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: reduced ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}
        {paths
          .filter((p) => p.won)
          .map((p) => (
            <motion.path
              key={`${p.id}-win`}
              data-winner-path={p.id}
              d={p.d}
              stroke="var(--color-volt)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: reduced ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}
      </svg>
    </div>
  );
}

/** Draw-in connector from Final into the Champion card. */
function FinalConnector({ done, reduced }: { done: boolean; reduced: boolean }) {
  return (
    <div aria-hidden className="relative hidden w-12 shrink-0 md:block">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        <motion.path
          d="M0 50 H100"
          stroke="var(--color-line-strong)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: reduced ? 1 : 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: reduced ? 0 : 0.65, delay: reduced ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
        />
        {done && (
          <motion.path
            data-winner-path="final"
            d="M0 50 H100"
            stroke="var(--color-volt)"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduced ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
      </svg>
    </div>
  );
}

export default function BracketPage() {
  const { t, ready } = useTournament();
  const reduced = Boolean(useReducedMotion());

  const sf1 = ready ? t.byId["M13"] : null;
  const sf2 = ready ? t.byId["M14"] : null;
  const fin = ready ? t.byId["M15"] : null;

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="নকআউট"
        title="সেমিফাইনাল ও ফাইনাল"
        description="গ্রুপ শেষ হলে জুটিগুলো নিজে থেকেই বসে যাবে।"
      />

      {!ready || !sf1 || !sf2 || !fin ? (
        <div className="min-h-[55vh]">
          <p className="text-muted">লোড হচ্ছে…</p>
        </div>
      ) : (
        <Reveal>
          <div className="flex flex-col gap-3 md:flex-row md:items-stretch md:gap-0">
            <div className="flex flex-1 flex-col justify-around gap-4">
              <Slot v={sf1} title="সেমিফাইনাল ১" />
              <Slot v={sf2} title="সেমিফাইনাল ২" />
            </div>

            <SfConnector sf1Done={sf1.status === "done"} sf2Done={sf2.status === "done"} reduced={reduced} />

            {/* Mobile vertical connector */}
            <div aria-hidden className="flex justify-center md:hidden">
              <span className={`h-6 w-0.5 rounded-full ${sf1.status === "done" || sf2.status === "done" ? "bg-volt" : "bg-line-strong"}`} />
            </div>

            <div className="flex flex-1 flex-col justify-center">
              <Slot v={fin} title="ফাইনাল" />
            </div>

            <FinalConnector done={fin.status === "done"} reduced={reduced} />

            {/* Mobile vertical connector */}
            <div aria-hidden className="flex justify-center md:hidden">
              <span className={`h-6 w-0.5 rounded-full ${fin.status === "done" ? "bg-volt" : "bg-line-strong"}`} />
            </div>

            <div className="flex flex-1 flex-col justify-center">
              {t.champion ? (
                <motion.div
                  data-champion-reveal="true"
                  initial={reduced ? false : { opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Card variant="volt" padding="lg" className="rounded-2xl text-center">
                    <TrophyIcon />
                    <p className="eyebrow mt-3 text-volt">চ্যাম্পিয়ন {bn(SEASON)}</p>
                    <p className="mt-2 text-2xl font-extrabold leading-tight sm:text-3xl">{t.champion.bn}</p>
                    {t.runnerUp && <p className="mt-2 text-sm text-muted">রানার্স-আপ: {t.runnerUp.bn}</p>}
                  </Card>
                </motion.div>
              ) : (
                <Card variant="default" padding="md" className="rounded-2xl text-center">
                  <TrophyIcon />
                  <p className="eyebrow mt-2 text-volt">চ্যাম্পিয়ন</p>
                  <p className="mt-1 text-xl font-bold">—</p>
                  <p className="mt-1 text-xs text-muted">ফাইনাল শেষ হলে এখানে দেখা যাবে।</p>
                </Card>
              )}
            </div>
          </div>
        </Reveal>
      )}
    </div>
  );
}
