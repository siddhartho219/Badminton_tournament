"use client";

import Link from "next/link";
import { HeroMatchCard } from "@/components/HeroMatchCard";
import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { RulesCard } from "@/components/RulesCard";
import { ShuttleHero } from "@/components/ShuttleHero";
import { Card, Section } from "@/components/ui";
import { useTournament } from "@/lib/store";

export default function Home() {
  const { t, ready, error } = useTournament();
  const recent = t.views.filter((v) => v.status === "done").slice(-4).reverse();
  const m = t.next;

  return (
    <div className="space-y-14 sm:space-y-16">
      <ShuttleHero>
        {error && (
          <Card variant="ember" padding="sm" className="mb-4 rounded-2xl text-sm">
            সার্ভার থেকে ডেটা আনা যায়নি; সর্বশেষ সেভ করা তথ্য দেখানো হচ্ছে।
          </Card>
        )}

        {!ready ? (
          <Card padding="lg" className="min-h-[260px] flex items-center justify-center">
            <p className="text-muted">লোড হচ্ছে…</p>
          </Card>
        ) : t.champion ? (
          <Reveal>
            <Card variant="volt" padding="lg" className="text-center">
              <p className="eyebrow text-volt">চ্যাম্পিয়ন ২০২৬</p>
              <p className="mt-2 text-4xl font-extrabold sm:text-5xl">{t.champion.bn}</p>
              {t.runnerUp && <p className="mt-2 text-muted">রানার্স-আপ: {t.runnerUp.bn}</p>}
            </Card>
          </Reveal>
        ) : (
          m && <HeroMatchCard match={m} isLive={!!t.live} />
        )}
      </ShuttleHero>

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
