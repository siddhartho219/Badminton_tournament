"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { Badge, Card, Section } from "@/components/ui";
import { Countdown } from "@/components/Countdown";
import { MatchRow } from "@/components/MatchRow";
import { Reveal, WordReveal } from "@/components/Reveal";
import { RulesCard } from "@/components/RulesCard";
import { Scoreboard } from "@/components/Scoreboard";
import { dateBn, dayInfo, teamName, timeBn } from "@/lib/format";
import { useTournament } from "@/lib/store";

export default function Home() {
  const { t, ready, error } = useTournament();
  const { scrollY } = useScroll();
  const yearY = useTransform(scrollY, [0, 500], [0, -90]);

  const recent = t.views.filter((v) => v.status === "done").slice(-4).reverse();
  const m = t.next;
  const day = m ? dayInfo(m.def.day) : null;

  return (
    <div className="space-y-16">
      <section className="relative pt-6">
        <motion.div
          aria-hidden
          style={{ y: yearY }}
          className="num pointer-events-none absolute -right-2 -top-6 select-none text-[11rem] text-white/[0.04] sm:text-[18rem]"
        >
          2026
        </motion.div>
        <p className="eyebrow mb-3 text-volt">ব্যাডমিন্টন · ডাবলস · ২০২৬</p>
        <h1 className="text-4xl font-extrabold leading-tight sm:text-6xl">
          <WordReveal text="শ্রী শ্রী রামকানাই" />
          <br />
          <WordReveal text="টুর্নামেন্ট" className="text-volt" />
        </h1>
        <p className="mt-4 max-w-xl text-muted">৮টি জুটি, দুই গ্রুপ, একটি ট্রফি। সূচি, লাইভ স্কোর আর প্রতি বছরের ইতিহাস এক জায়গায়।</p>
      </section>

      {error && (
        <Card variant="ember" padding="sm" className="rounded-2xl text-sm">
          সার্ভার থেকে ডেটা আনা যায়নি; সর্বশেষ সেভ করা তথ্য দেখানো হচ্ছে।
        </Card>
      )}

      {!ready ? (
        <p className="text-muted">লোড হচ্ছে…</p>
      ) : t.champion ? (
        <Reveal>
          <Card variant="volt" padding="lg" className="text-center">
            <p className="eyebrow text-volt">চ্যাম্পিয়ন ২০২৬</p>
            <p className="mt-2 text-4xl font-extrabold sm:text-5xl">{t.champion.bn}</p>
            {t.runnerUp && <p className="mt-2 text-muted">রানার্স-আপ: {t.runnerUp.bn}</p>}
          </Card>
        </Reveal>
      ) : (
        m && (
          <Reveal>
            <Card padding="lg">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <p className="eyebrow text-volt">{t.live ? "এখন চলছে" : "পরের ম্যাচ"}</p>
                <Badge variant="day" accent={day?.accent}>
                  {day?.bn} · {dateBn(m.def.day)}
                </Badge>
              </div>

              {t.live ? (
                <Link href={`/match/${m.def.id}`} className="block">
                  <Scoreboard v={m} />
                </Link>
              ) : (
                <>
                  <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
                    <p className="text-center text-2xl font-bold sm:text-3xl">{teamName(m.teamA, m.placeholderA)}</p>
                    <p className="text-center text-sm text-muted">বনাম</p>
                    <p className="text-center text-2xl font-bold sm:text-3xl">{teamName(m.teamB, m.placeholderB)}</p>
                  </div>
                  <div className="mt-6 flex flex-col items-center gap-3">
                    <Countdown to={m.startsAt} />
                    <p className="text-sm text-muted">শুরু: {timeBn(m.startsAt)}</p>
                  </div>
                </>
              )}
            </Card>
          </Reveal>
        )
      )}

      {ready && recent.length > 0 && (
        <Section title="সাম্প্রতিক ফলাফল" rule>
          <div className="space-y-2">
            {recent.map((v, i) => (
              <Reveal key={v.def.id} delay={i * 0.05}>
                <MatchRow v={v} />
              </Reveal>
            ))}
          </div>
        </Section>
      )}

      <Reveal>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { href: "/schedule", title: "পুরো সূচি", sub: "কে কার বিপক্ষে, কখন" },
            { href: "/groups", title: "গ্রুপ টেবিল", sub: "কারা সেমিফাইনালের পথে" },
            { href: "/bracket", title: "নকআউট", sub: "সেমিফাইনাল ও ফাইনাল" },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="group block">
              <Card padding="md" className="h-full rounded-2xl transition group-hover:border-volt-line group-hover:bg-surface-2">
                <p className="text-lg font-bold">
                  {c.title} <span aria-hidden className="inline-block transition group-hover:translate-x-1">→</span>
                </p>
                <p className="mt-1 text-sm text-muted">{c.sub}</p>
              </Card>
            </Link>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <RulesCard />
      </Reveal>
    </div>
  );
}
