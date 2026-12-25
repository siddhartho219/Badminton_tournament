"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { HeroCourtLines } from "@/components/HeroCourtLines";
import { HeroMatchCard } from "@/components/HeroMatchCard";
import { HomeStandings } from "@/components/HomeStandings";
import { MatchRow } from "@/components/MatchRow";
import { PushAlertButton } from "@/components/PushAlertButton";
import { Reveal } from "@/components/Reveal";
import { ShuttleHero } from "@/components/ShuttleHero";
import { HeroMatchSkeleton } from "@/components/Skeleton";
import { WinterMist } from "@/components/WinterMist";
import { WhatsHotTicker } from "@/components/WhatsHotTicker";
import { Card, Section } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useTournament } from "@/lib/store";

const QUICK_KEYS = [
  { href: "/schedule", key: "schedule" },
  { href: "/groups", key: "groups" },
  { href: "/bracket", key: "bracket" },
] as const;

function QuickIcon({ kind }: { kind: (typeof QUICK_KEYS)[number]["key"] }) {
  switch (kind) {
    case "schedule":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4 text-volt sm:size-5" aria-hidden="true">
          <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
          <path d="M6.5 2.8v3.2M13.5 2.8v3.2M3 8.5h14" strokeLinecap="round" />
        </svg>
      );
    case "groups":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4 text-volt sm:size-5" aria-hidden="true">
          <rect x="3" y="3.5" width="14" height="13" rx="2" />
          <path d="M3 8h14M3 12.2h14M8.2 8v8.5" strokeLinecap="round" />
        </svg>
      );
    case "bracket":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4 text-volt sm:size-5" aria-hidden="true">
          <path d="M3 5h4.5v10H3M7.5 10h4M11.5 6.5h2v7h-2M13.5 10H17" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export default function Home() {
  const { t, ready, error } = useTournament();
  const { tr, lang } = useI18n();
  const recent = t.views.filter((v) => v.status === "done").slice(-4).reverse();
  const m = t.next;

  return (
    <>
      <div
        aria-hidden="true"
        className={`floodlight-mask pointer-events-none fixed inset-x-0 top-0 z-0 h-[760px] max-h-screen overflow-hidden ${
          t.live ? "floodlights-live" : ""
        }`}
      >
        <div className="floodlight-left absolute inset-0" />
        <div className="floodlight-right absolute inset-0" />
      </div>
      <HeroCourtLines />
      <WinterMist />
      <div className="relative z-[1] space-y-12 sm:space-y-16">
      <ShuttleHero>
        {error && (
          <Card variant="ember" padding="sm" className="mb-4 rounded-2xl text-sm">
            {tr.hero.loadError}
          </Card>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {!ready ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <HeroMatchSkeleton />
            </motion.div>
          ) : t.champion ? (
            <motion.div
              key="champion"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <Card variant="volt" padding="lg" className="text-center">
                <p className="eyebrow text-volt">{tr.hero.championYear}</p>
                <p className="mt-2 text-4xl font-extrabold leading-[1.2] sm:text-5xl">
                  {lang === "en" ? t.champion.en : t.champion.bn}
                </p>
                {t.runnerUp && (
                  <p className="mt-2 text-muted">
                    {tr.hero.runnerUp}: {lang === "en" ? t.runnerUp.en : t.runnerUp.bn}
                  </p>
                )}
              </Card>
            </motion.div>
          ) : (
            m && (
              <motion.div
                key={`match-${m.def.id}-${t.live ? "live" : "next"}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <HeroMatchCard match={m} isLive={!!t.live} />
              </motion.div>
            )
          )}
        </AnimatePresence>

        <div className="mt-4">
          <PushAlertButton />
        </div>
      </ShuttleHero>

      <WhatsHotTicker />

      <Reveal>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {QUICK_KEYS.map((c) => (
            <Link key={c.href} href={c.href} className="group block min-w-0">
              <Card
                padding="none"
                className="surface-hairline flex h-full min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl border-hairline px-2 py-3 text-center transition group-hover:border-volt-line group-hover:bg-surface-2 sm:min-h-[104px] sm:items-start sm:justify-between sm:p-5 sm:text-left"
              >
                <QuickIcon kind={c.key} />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold leading-[1.25] text-fg sm:text-lg">
                    {tr.hero.quick[c.key].title}
                    <span aria-hidden className="ml-1 hidden transition group-hover:translate-x-1 sm:inline-block">
                      →
                    </span>
                  </p>
                  <p className="mt-1 hidden text-sm leading-[1.5] text-muted sm:block">
                    {tr.hero.quick[c.key].sub}
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </Reveal>

      {ready && recent.length > 0 && (
        <Section id="results" className="scroll-mt-24" title={tr.hero.recentTitle} rule>
          <div className="space-y-2">
            {recent.map((v, i) => (
              <Reveal key={v.def.id} delay={i * 0.05}>
                <MatchRow v={v} />
              </Reveal>
            ))}
          </div>
        </Section>
      )}

      <HomeStandings />
      </div>
    </>
  );
}
