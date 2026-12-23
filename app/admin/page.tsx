"use client";

import Link from "next/link";
import { AdminGate } from "@/components/AdminGate";
import { AdminMatchRow, GuardedReset } from "@/components/admin";
import { Badge, Button, Card, Section } from "@/components/ui";
import { useOrganizer } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { groupMatchesByDay } from "@/lib/schedule-helpers";
import { useTournament } from "@/lib/store";
import type { MatchView } from "@/lib/tournament";

function FeaturedMatchCard({ v, isLive }: { v: MatchView; isLive: boolean }) {
  const { tr, digits, formatTime, teamText } = useI18n();
  const nameA = teamText(v.teamA, v.placeholderA, v.def, "a");
  const nameB = teamText(v.teamB, v.placeholderB, v.def, "b");
  const stageLabel =
    v.def.stage === "group" && v.def.group
      ? `${tr.hero.group} ${v.def.group}`
      : v.def.stage === "sf"
        ? tr.hero.sf
        : tr.hero.final;
  const ctaLabel = isLive
    ? tr.admin.featuredLiveCta
    : v.canScore
      ? tr.admin.featuredNextCta
      : tr.admin.featuredSetupCta;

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
                {tr.status.liveNow}
              </Badge>
            ) : (
              <Badge variant="neutral" className="border-volt-line/40 bg-volt-soft text-volt">
                {tr.status.upcoming}
              </Badge>
            )}
            <Badge variant={v.def.stage === "group" ? "group" : "neutral"}>
              {tr.hero.match} {digits(v.def.no)} · {stageLabel}
            </Badge>
          </div>
          {!isLive && (
            <span className="text-xs font-semibold tabular-nums text-muted sm:text-sm">
              {v.startsAt !== null ? formatTime(v.startsAt) : tr.status.tbd}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xl font-extrabold leading-snug sm:text-2xl">
              <span className={v.teamA ? "text-fg" : "text-muted"}>{nameA}</span>
              <span className="mx-2 text-sm font-medium text-muted">{tr.hero.vs}</span>
              <span className={v.teamB ? "text-fg" : "text-muted"}>{nameB}</span>
            </p>
            {isLive ? (
              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted sm:text-sm">
                <span className="tabular-nums">{tr.admin.featuredRallies(v.state.events.length)}</span>
                {v.server && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="font-semibold text-volt">
                      {tr.admin.featuredServe(v.server === "a" ? nameA : nameB)}
                    </span>
                  </>
                )}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-muted sm:text-sm">
                {v.canScore ? tr.admin.featuredNextHint : tr.admin.featuredLockedHint}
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
            {tr.admin.tvBoard}
          </Link>
        </div>
      </div>
    </Card>
  );
}

function Inner() {
  const { t, mode, resetLocal } = useTournament();
  const o = useOrganizer();
  const { tr, lang, digits, formatDate, dayName } = useI18n();

  const totalMatches = t.views.length;
  const liveCount = t.views.filter((v) => v.status === "live").length;
  const doneCount = t.views.filter((v) => v.status === "done").length;
  const remainingCount = totalMatches - doneCount - liveCount;
  const totalRallies = t.views.reduce((sum, v) => sum + v.state.events.length, 0);
  const progressRatio = totalMatches > 0 ? doneCount / totalMatches : 0;

  const grouped = groupMatchesByDay(t.views);
  const featured = t.live ?? t.next;

  return (
    <div className="space-y-8 pb-6">
      {/* Compact Console Header */}
      <header className="border-b border-line pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <p className="eyebrow text-volt">{tr.admin.eyebrow}</p>
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
              {tr.admin.title}
            </h1>
            <p className="text-sm text-muted">{tr.admin.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/tv"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line-strong bg-surface-2 px-4 text-sm font-semibold text-fg transition hover:border-volt-line hover:text-volt"
            >
              {tr.admin.tvBoard} ↗
            </Link>
            {o.email && (
              <span className="max-w-[14rem] truncate rounded-full border border-line bg-surface px-3 py-2 text-xs text-muted">
                {o.email}
              </span>
            )}
            {o.email && (
              <Button variant="outline" size="sm" onClick={o.signOut}>
                {tr.admin.logout}
              </Button>
            )}
            {mode === "local" && (
              <GuardedReset
                label={tr.admin.clearLocal}
                confirmLabel={tr.admin.clearLocalConfirm}
                cancelLabel={tr.admin.cancel}
                onConfirm={resetLocal}
              />
            )}
          </div>
        </div>
      </header>

      {/* KPI Strip */}
      <section aria-label={tr.admin.title} className="space-y-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div
            className={`card-specular overflow-hidden rounded-2xl border px-4 py-3.5 ${
              liveCount > 0 ? "card-specular-live bg-volt-soft/40" : "bg-surface"
            }`}
          >
            <p className="text-xs font-medium text-muted">{tr.admin.kpiLive}</p>
            <p className={`mt-1 text-2xl font-extrabold tabular-nums leading-[1.2] ${liveCount > 0 ? "text-volt" : "text-fg"}`}>
              {digits(liveCount)}
            </p>
          </div>
          <div className="card-specular overflow-hidden rounded-2xl border bg-surface px-4 py-3.5">
            <p className="text-xs font-medium text-muted">{tr.admin.kpiDone}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums leading-[1.2] text-fg">
              {digits(doneCount)}
              <span className="text-base font-semibold text-muted">/{digits(totalMatches)}</span>
            </p>
          </div>
          <div className="card-specular overflow-hidden rounded-2xl border bg-surface px-4 py-3.5">
            <p className="text-xs font-medium text-muted">{tr.admin.kpiRemaining}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums leading-[1.2] text-fg">
              {digits(remainingCount)}
            </p>
          </div>
          <div className="card-specular overflow-hidden rounded-2xl border bg-surface px-4 py-3.5">
            <p className="text-xs font-medium text-muted">{tr.admin.kpiRallies}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums leading-[1.2] text-fg">
              {digits(totalRallies)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            aria-label={tr.admin.progressDone(Math.round(progressRatio * 100))}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
          >
            <div
              className="h-full origin-left rounded-full bg-volt transition-transform duration-300"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
          <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">
            {tr.admin.progressDone(Math.round(progressRatio * 100))}
          </span>
        </div>
      </section>

      {/* Featured Live / Next Match / Champion Card */}
      {featured ? (
        <FeaturedMatchCard v={featured} isLive={!!t.live} />
      ) : t.champion ? (
        <Card variant="volt" padding="md" className="card-specular card-specular-live overflow-hidden">
          <p className="eyebrow text-volt">{tr.admin.tournamentDone}</p>
          <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
            {tr.admin.championLabel(lang === "en" ? t.champion.en : t.champion.bn)}
          </h2>
          {t.runnerUp && (
            <p className="mt-1 text-sm text-muted">
              {tr.admin.runnerUpLabel(lang === "en" ? t.runnerUp.en : t.runnerUp.bn)}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Link
              href="/bracket"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-volt px-5 text-sm font-bold text-bg transition hover:brightness-105"
            >
              {tr.admin.knockoutResults}
            </Link>
            <Link
              href="/tv"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong bg-surface-2 px-5 text-sm font-semibold text-fg transition hover:border-volt-line hover:text-volt"
            >
              {tr.admin.tvBoard}
            </Link>
          </div>
        </Card>
      ) : null}

      {/* Dynamic Day-Grouped Matches (configured DAYS + any new rescheduled dates sorted chronologically) */}
      <div className="space-y-9">
        {grouped.days.map((group) => {
          if (group.matches.length === 0) return null;
          const dayDone = group.matches.filter((v) => v.status === "done").length;
          return (
            <Section
              key={group.date}
              accent={group.accent}
              rule
              title={
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span>{dayName(group.date, true)}</span>
                  <span className="text-sm font-normal text-muted">{formatDate(group.date)}</span>
                  {group.isCustomDay && (
                    <Badge variant="neutral" className="border-volt-line/40 bg-volt-soft text-volt">
                      {tr.admin.customDayNote}
                    </Badge>
                  )}
                </span>
              }
              meta={
                <span className="tabular-nums">
                  {tr.schedule.doneCount(dayDone, group.matches.length)}
                </span>
              }
            >
              <div className="space-y-2.5">
                {group.matches.map((v) => (
                  <AdminMatchRow key={v.def.id} v={v} />
                ))}
              </div>
            </Section>
          );
        })}

        {/* Undated Knockout / TBD Matches */}
        {grouped.tbd.length > 0 && (
          <Section
            accent="var(--color-volt)"
            rule
            title={
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span>{tr.admin.knockoutTitle}</span>
                <span className="text-sm font-normal text-muted">{tr.admin.knockoutNote}</span>
              </span>
            }
            meta={
              <span className="tabular-nums">
                {tr.schedule.doneCount(
                  grouped.tbd.filter((v) => v.status === "done").length,
                  grouped.tbd.length,
                )}
              </span>
            }
          >
            <div className="space-y-2.5">
              {grouped.tbd.map((v) => (
                <AdminMatchRow key={v.def.id} v={v} />
              ))}
            </div>
          </Section>
        )}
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
