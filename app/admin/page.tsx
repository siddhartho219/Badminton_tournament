"use client";

import Link from "next/link";
import { AdminGate } from "@/components/AdminGate";
import { AdminMatchRow, GuardedReset } from "@/components/admin";
import { Badge, Button, Card, Section } from "@/components/ui";
import { DAYS, TBD_DAY } from "@/lib/config";
import { bn, dateBn, timeBn } from "@/lib/format";
import { useTournament } from "@/lib/store";
import { useOrganizer } from "@/lib/auth";
import type { MatchView } from "@/lib/tournament";

function stageLabelOf(v: MatchView): string {
  if (v.def.stage === "group" && v.def.group) return `গ্রুপ ${v.def.group}`;
  if (v.def.stage === "sf") return "সেমিফাইনাল";
  return "ফাইনাল";
}

function FeaturedMatchCard({ v, isLive }: { v: MatchView; isLive: boolean }) {
  const nameA = v.teamA?.bn ?? v.placeholderA;
  const nameB = v.teamB?.bn ?? v.placeholderB;
  const ctaLabel = isLive
    ? "লাইভ স্কোরবোর্ড খুলুন"
    : v.canScore
      ? "ম্যাচ কন্ট্রোল খুলুন"
      : "জুটি নির্ধারণ করুন";

  return (
    <Card
      padding="none"
      className={`card-specular overflow-hidden ${
        isLive ? "card-specular-live bg-volt-soft/35" : "bg-surface-2"
      }`}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isLive ? (
              <Badge variant="status" status="live" pulse>
                <span aria-hidden className="inline-block size-1.5 rounded-full bg-bg" />
                এখন চলছে
              </Badge>
            ) : (
              <Badge variant="neutral" className="border-volt-line/40 bg-volt-soft text-volt">
                পরের ম্যাচ
              </Badge>
            )}
            <Badge variant={v.def.stage === "group" ? "group" : "neutral"}>
              ম্যাচ {bn(v.def.no)} · {stageLabelOf(v)}
            </Badge>
          </div>
          {!isLive && (
            <span className="text-xs font-semibold tabular-nums text-muted sm:text-sm">
              {v.startsAt !== null ? timeBn(v.startsAt) : "তারিখ পরে"}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xl font-extrabold leading-snug sm:text-2xl">
              <span className={v.teamA ? "text-fg" : "text-muted"}>{nameA}</span>
              <span className="mx-2 text-sm font-medium text-muted">বনাম</span>
              <span className={v.teamB ? "text-fg" : "text-muted"}>{nameB}</span>
            </p>
            {isLive ? (
              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted sm:text-sm">
                <span className="tabular-nums">মোট {bn(v.state.events.length)} র‍্যালি</span>
                {v.server && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="font-semibold text-volt">
                      সার্ভ: {v.server === "a" ? nameA : nameB}
                    </span>
                  </>
                )}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-muted sm:text-sm">
                {v.canScore
                  ? "প্রথম সার্ভ বেছে ম্যাচ শুরু করতে নিচের বাটনে ট্যাপ করুন।"
                  : "গ্রুপ পর্ব শেষ হলে বা হাতে জুটি বসালে স্কোর দেওয়া যাবে।"}
              </p>
            )}
          </div>

          {isLive && (
            <div className="flex shrink-0 items-baseline gap-2 self-start rounded-2xl border border-volt-line/35 bg-bg/70 px-4 py-2 sm:self-center">
              <span className="num text-4xl text-volt sm:text-5xl">{v.score.a}</span>
              <span className="num text-2xl text-muted">–</span>
              <span className="num text-4xl text-fg sm:text-5xl">{v.score.b}</span>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href={`/admin/match/${v.def.id}`}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-volt px-6 text-sm font-bold text-bg transition hover:brightness-105 active:scale-[0.98] sm:flex-initial sm:text-base"
          >
            <span>{ctaLabel}</span>
            <span aria-hidden>→</span>
          </Link>
          <Link
            href="/tv"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-line-strong bg-bg/60 px-5 text-sm font-semibold text-fg transition hover:border-volt-line/60 hover:text-volt active:scale-[0.98]"
          >
            টিভি মোড
          </Link>
        </div>
      </div>
    </Card>
  );
}

function Inner() {
  const { t, mode, resetLocal } = useTournament();
  const o = useOrganizer();

  const totalMatches = t.views.length;
  const liveCount = t.views.filter((v) => v.status === "live").length;
  const doneCount = t.views.filter((v) => v.status === "done").length;
  const remainingCount = totalMatches - doneCount - liveCount;
  const totalRallies = t.views.reduce((sum, v) => sum + v.state.events.length, 0);
  const progressRatio = totalMatches > 0 ? doneCount / totalMatches : 0;

  const knockoutMatches = t.views.filter((v) => v.def.day === TBD_DAY);
  const featured = t.live ?? t.next;

  return (
    <div className="space-y-8 pb-6">
      {/* Compact Console Header */}
      <header className="border-b border-line pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <p className="eyebrow text-volt">অর্গানাইজার কনসোল</p>
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
              ম্যাচ কন্ট্রোল সেন্টার
            </h1>
            <p className="text-sm text-muted">
              স্কোর আপডেট, সার্ভ ট্র্যাকিং ও নকআউট নিয়ন্ত্রণ এক জায়গায়।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/tv"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line-strong bg-surface-2 px-4 text-sm font-semibold text-fg transition hover:border-volt-line hover:text-volt"
            >
              টিভি বোর্ড ↗
            </Link>
            {o.email && (
              <span className="max-w-[14rem] truncate rounded-full border border-line bg-surface px-3 py-2 text-xs text-muted">
                {o.email}
              </span>
            )}
            {o.email && (
              <Button variant="outline" size="sm" onClick={o.signOut}>
                লগআউট
              </Button>
            )}
            {mode === "local" && (
              <GuardedReset
                label="লোকাল ডেটা মুছুন"
                confirmLabel="সব মুছে ফেলুন"
                onConfirm={resetLocal}
              />
            )}
          </div>
        </div>
      </header>

      {/* KPI Strip */}
      <section aria-label="টুর্নামেন্ট সারসংক্ষেপ" className="space-y-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div
            className={`card-specular overflow-hidden rounded-2xl border px-4 py-3.5 ${
              liveCount > 0 ? "card-specular-live bg-volt-soft/40" : "bg-surface"
            }`}
          >
            <p className="text-xs font-medium text-muted">লাইভ ম্যাচ</p>
            <p className={`mt-1 text-2xl font-extrabold tabular-nums leading-[1.2] ${liveCount > 0 ? "text-volt" : "text-fg"}`}>
              {bn(liveCount)}
            </p>
          </div>
          <div className="card-specular overflow-hidden rounded-2xl border bg-surface px-4 py-3.5">
            <p className="text-xs font-medium text-muted">সম্পন্ন</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums leading-[1.2] text-fg">
              {bn(doneCount)}
              <span className="text-base font-semibold text-muted">/{bn(totalMatches)}</span>
            </p>
          </div>
          <div className="card-specular overflow-hidden rounded-2xl border bg-surface px-4 py-3.5">
            <p className="text-xs font-medium text-muted">বাকি ম্যাচ</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums leading-[1.2] text-fg">
              {bn(remainingCount)}
            </p>
          </div>
          <div className="card-specular overflow-hidden rounded-2xl border bg-surface px-4 py-3.5">
            <p className="text-xs font-medium text-muted">র‍্যালি লগ</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums leading-[1.2] text-fg">
              {bn(totalRallies)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            aria-label={`অগ্রগতি ${bn(Math.round(progressRatio * 100))}%`}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
          >
            <div
              className="h-full origin-left rounded-full bg-volt transition-transform duration-300"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
          <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">
            {bn(Math.round(progressRatio * 100))}% শেষ
          </span>
        </div>
      </section>

      {/* Featured Live / Next Match / Champion Card */}
      {featured ? (
        <FeaturedMatchCard v={featured} isLive={!!t.live} />
      ) : t.champion ? (
        <Card variant="volt" padding="md" className="card-specular card-specular-live overflow-hidden">
          <p className="eyebrow text-volt">টুর্নামেন্ট সম্পন্ন</p>
          <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
            চ্যাম্পিয়ন: {t.champion.bn}
          </h2>
          {t.runnerUp && (
            <p className="mt-1 text-sm text-muted">রানার্স-আপ: {t.runnerUp.bn}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Link
              href="/bracket"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-volt px-5 text-sm font-bold text-bg transition hover:brightness-105"
            >
              নকআউট ফলাফল
            </Link>
            <Link
              href="/tv"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong bg-surface-2 px-5 text-sm font-semibold text-fg transition hover:border-volt-line hover:text-volt"
            >
              টিভি বোর্ড
            </Link>
          </div>
        </Card>
      ) : null}

      {/* Day-Grouped Scheduled Matches */}
      <div className="space-y-9">
        {DAYS.map((d) => {
          const dayMatches = t.views.filter((v) => v.def.day === d.date);
          const dayDone = dayMatches.filter((v) => v.status === "done").length;
          return (
            <Section
              key={d.date}
              accent={d.accent}
              rule
              title={
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span>{d.bn}</span>
                  <span className="text-sm font-normal text-muted">{dateBn(d.date)}</span>
                </span>
              }
              meta={
                <span className="tabular-nums">
                  {bn(dayDone)}/{bn(dayMatches.length)} শেষ
                </span>
              }
            >
              <div className="space-y-2.5">
                {dayMatches.map((v) => (
                  <AdminMatchRow key={v.def.id} v={v} />
                ))}
              </div>
            </Section>
          );
        })}

        {/* Knockout Matches (Semifinals & Final — day === TBD_DAY) */}
        {knockoutMatches.length > 0 && (
          <Section
            accent="var(--color-volt)"
            rule
            title={
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span>নকআউট পর্ব</span>
                <span className="text-sm font-normal text-muted">তারিখ ও সময় পরে ঘোষণা</span>
              </span>
            }
            meta={
              <span className="tabular-nums">
                {bn(knockoutMatches.filter((v) => v.status === "done").length)}/{bn(knockoutMatches.length)} শেষ
              </span>
            }
          >
            <div className="space-y-2.5">
              {knockoutMatches.map((v) => (
                <AdminMatchRow key={v.def.id} v={v} />
              ))}
            </div>
          </Section>
        )}
      </div>

      {/* Quick Footer Links */}
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5 text-sm">
        <Link href="/" className="inline-flex min-h-[44px] items-center text-muted transition hover:text-fg">
          ← পাবলিক সাইট
        </Link>
        <span aria-hidden className="text-line-strong">·</span>
        <Link href="/schedule" className="inline-flex min-h-[44px] items-center text-muted transition hover:text-fg">
          সূচি
        </Link>
        <span aria-hidden className="text-line-strong">·</span>
        <Link href="/groups" className="inline-flex min-h-[44px] items-center text-muted transition hover:text-fg">
          গ্রুপ টেবিল
        </Link>
        <span aria-hidden className="text-line-strong">·</span>
        <Link href="/bracket" className="inline-flex min-h-[44px] items-center text-muted transition hover:text-fg">
          নকআউট
        </Link>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <AdminGate>
      <Inner />
    </AdminGate>
  );
}
