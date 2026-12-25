"use client";

import { getAuth } from "firebase/auth";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminGate } from "@/components/AdminGate";
import { CopyScoreButton } from "@/components/CopyScoreButton";
import {
  GuardedReset,
  PushStatusPill,
  RallyTape,
  ReschedulePanel,
  type PushAlertState,
} from "@/components/admin";
import { Badge, Button, Card } from "@/components/ui";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";
import { detectMilestone, type NotifyRequestBody } from "@/lib/push";
import { calloutOf, isValidFinalScore, replay } from "@/lib/rules";
import { nextMatchOnDay } from "@/lib/schedule-helpers";
import { TEAMS } from "@/lib/seed";
import { useI18n } from "@/lib/i18n";
import { useTournament } from "@/lib/store";
import { emptyState, type Side } from "@/lib/types";

async function firePushAlert(payload: NotifyRequestBody): Promise<void> {
  if (!isFirebaseConfigured) return;
  const fb = getFirebase();
  const user = fb ? getAuth(fb.app).currentUser : null;
  if (!user) throw new Error("not_signed_in");
  const idToken = await user.getIdToken();
  const res = await fetch("/api/notify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
    keepalive: true,
  });
  if (!res.ok) throw new Error(`notify_${res.status}`);
}

const currentMs = () => Date.now();

function RollingDigit({ value }: { value: number }) {
  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="inline-block"
          initial={{ y: "60%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-60%", opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Scorer({ id }: { id: string }) {
  const { t, save } = useTournament();
  const { tr, lang, digits, teamText } = useI18n();
  const v = t.byId[id];
  const [ma, setMa] = useState("");
  const [mb, setMb] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastTap, setLastTap] = useState<Side | null>(null);
  const [pushState, setPushState] = useState<PushAlertState>({ status: "idle" });

  useEffect(() => {
    if (!lastTap) return;
    const timer = setTimeout(() => setLastTap(null), 180);
    return () => clearTimeout(timer);
  }, [lastTap]);

  if (!v) notFound();

  const st = v.state;
  const nameOf = (s: Side) =>
    s === "a"
      ? teamText(v.teamA, v.placeholderA, v.def, "a")
      : teamText(v.teamB, v.placeholderB, v.def, "b");
  const placeholderOf = (s: Side) =>
    teamText(null, s === "a" ? v.placeholderA : v.placeholderB, v.def, s);
  const stageLabel =
    v.def.stage === "group" && v.def.group
      ? `${tr.hero.group} ${v.def.group}`
      : v.def.stage === "sf"
        ? tr.hero.sf
        : tr.hero.final;

  const game = st.manual ? null : replay(st.events);
  // Under local rules, serve changes every 2 rallies: 0 -> 1/2, 1 -> 2/2.
  const serveIndex = game ? (game.rallies % 2) + 1 : null;
  const nextOnDay = nextMatchOnDay(v, t.views);

  const run = (next: typeof st) => {
    const milestone = detectMilestone(st, next);
    const nextGame = next.manual
      ? {
          a: next.manual.a,
          b: next.manual.b,
          winner: (next.manual.a > next.manual.b ? "a" : "b") as Side,
        }
      : replay(next.events);
    const callout = next.manual ? null : calloutOf(nextGame);

    setErr(null);
    if (isFirebaseConfigured) setSaving(true);

    return save(id, next)
      .then(() => {
        if (!milestone || !isFirebaseConfigured) return;
        const payload: NotifyRequestBody = {
          matchId: v.def.id,
          matchNo: v.def.no,
          milestone,
          teamABn: v.teamA?.bn ?? v.placeholderA,
          teamAEn: v.teamA?.en ?? v.placeholderA,
          teamBBn: v.teamB?.bn ?? v.placeholderB,
          teamBEn: v.teamB?.en ?? v.placeholderB,
          scoreA: nextGame.a,
          scoreB: nextGame.b,
          leaderSide: callout?.sides[0] ?? null,
          winnerSide: nextGame.winner,
        };
        setPushState({ status: "sending", milestone });
        // Fire-and-forget so slow/failing push never blocks live scoring.
        void firePushAlert(payload)
          .then(() => setPushState({ status: "sent", milestone }))
          .catch(() => setPushState({ status: "error", milestone }));
      })
      .catch((e) => setErr(String(e?.message ?? e)))
      .finally(() => {
        if (isFirebaseConfigured) setSaving(false);
      });
  };

  const rally = (s: Side) => {
    setLastTap(s);
    void run({
      ...st,
      started: true,
      startedAt: st.startedAt ?? currentMs(),
      events: st.events + s,
    });
  };
  const undo = () => void run({ ...st, events: st.events.slice(0, -1) });

  const live = v.status === "live";
  const done = v.status === "done";
  const idle = v.status === "scheduled";

  const saveManual = () => {
    const a = Number(ma);
    const b = Number(mb);
    if (!isValidFinalScore(a, b)) {
      setErr(tr.admin.invalidScore);
      return;
    }
    setErr(null);
    void run({ ...st, started: true, manual: { a, b } });
  };

  const calloutLabel = v.callout
    ? v.callout.kind === "gameBall"
      ? tr.admin.gameBall
      : tr.admin.hopeBall
    : null;

  const winnerDisplay = v.winnerTeam
    ? lang === "en"
      ? v.winnerTeam.en
      : v.winnerTeam.bn
    : "";

  const hasTeamOverrides = Boolean(st.teamA || st.teamB);

  return (
    <div className="space-y-4">
      {/* Compact Umpire Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold text-fg transition hover:border-line-strong hover:bg-surface-2"
          >
            {tr.admin.backToAllMatches}
          </Link>
          <span className="truncate text-xs font-bold text-muted sm:text-sm">
            {tr.hero.match} {digits(v.def.no)} · {stageLabel}
          </span>
          {v.isPostponed && (
            <Badge variant="status" status="tie">
              {tr.status.postponed}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <CopyScoreButton match={v} className="min-h-[44px]" />
          <Link
            href="/tv"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full border border-line bg-surface px-3 text-xs font-bold text-muted transition hover:border-volt-line/60 hover:text-volt"
          >
            {tr.admin.tvShort} ↗
          </Link>
        </div>
      </header>

      {/* Semantic heading for screen readers */}
      <h1 className="sr-only">
        {tr.hero.match} {digits(v.def.no)}: {nameOf("a")} {tr.hero.vs} {nameOf("b")}
      </h1>

      {!v.canScore ? (
        <Card padding="md" className="card-specular rounded-2xl bg-surface text-sm text-muted">
          {tr.admin.cannotScore}
        </Card>
      ) : (
        <>
          {/* Courtside Broadcast Scoreboard — A/B scores MUST remain the first two .num elements */}
          <section
            aria-label={tr.admin.scoreboardAria}
            aria-live="polite"
            aria-atomic="true"
            className="grid grid-cols-2 gap-2.5 sm:gap-4"
          >
            {(["a", "b"] as Side[]).map((s) => {
              const name = nameOf(s);
              const isWinner = v.winner === s;
              const isServing = live && v.server === s;
              const isMutedSide = done && !isWinner;
              const flagged = v.callout?.sides.includes(s);
              const isGameBall = flagged && v.callout?.kind === "gameBall";

              const topBar =
                s === "a"
                  ? isGameBall
                    ? "border-t-2 border-t-ember"
                    : "border-t-2 border-t-volt"
                  : isGameBall
                    ? "border-t-2 border-t-ember"
                    : "border-t-2 border-t-white/45";

              const tileTone = isWinner
                ? "card-specular card-specular-live bg-volt-soft"
                : isGameBall
                  ? "card-specular card-specular-ember bg-ember-soft"
                  : isServing
                    ? "card-specular card-specular-live bg-surface-2"
                    : isMutedSide
                      ? "card-specular card-specular-muted bg-surface/65"
                      : "card-specular bg-surface-2/80";

              return (
                <div
                  key={s}
                  className={`relative flex flex-col items-center overflow-hidden rounded-2xl border px-2.5 pb-4 pt-3.5 text-center transition-colors sm:px-4 sm:pb-5 sm:pt-4 ${topBar} ${tileTone}`}
                >
                  <p
                    className={`flex min-h-[2.6rem] items-center justify-center text-sm font-bold leading-snug sm:text-lg ${
                      isMutedSide ? "text-muted" : "text-fg"
                    }`}
                  >
                    {name}
                  </p>
                  <p
                    className={`num mt-0.5 text-[4.6rem] sm:text-[6.5rem] ${
                      isWinner
                        ? "text-volt"
                        : isGameBall
                          ? "text-ember"
                          : isMutedSide
                            ? "text-muted"
                            : "text-fg"
                    }`}
                  >
                    <RollingDigit value={v.score[s]} />
                  </p>
                  <div className="mt-2.5 flex min-h-7 flex-wrap items-center justify-center gap-1.5 text-xs">
                    {isServing && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-volt-line bg-volt-soft px-2.5 py-0.5 font-bold text-volt">
                        <span aria-hidden className="pulse inline-block size-1.5 rounded-full bg-volt" />
                        {tr.admin.serveLabel(serveIndex)}
                      </span>
                    )}
                    {flagged && calloutLabel && v.callout && (
                      <Badge variant="status" status={isGameBall ? "gameBall" : "hope"}>
                        {calloutLabel}
                      </Badge>
                    )}
                    {isWinner && (
                      <Badge variant="status" status="winner">
                        {tr.admin.winnerBadge}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Pre-match: First Server Coin Toss */}
          {idle && (
            <Card padding="md" className="card-specular rounded-2xl bg-surface">
              <p className="mb-1 text-base font-bold">{tr.admin.firstServerTitle}</p>
              <p className="mb-4 text-xs text-muted">{tr.admin.firstServerRules}</p>
              <div className="grid grid-cols-2 gap-3">
                {(["a", "b"] as Side[]).map((s) => {
                  const selected = st.firstServer === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => void run({ ...st, firstServer: s })}
                      className={`flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-3 text-center transition active:scale-[0.98] ${
                        selected
                          ? "border-volt-line bg-volt-soft font-bold text-volt"
                          : "border-line bg-surface-2 text-fg hover:border-line-strong"
                      }`}
                    >
                      <span className="text-[11px] font-medium opacity-80">
                        {selected ? tr.admin.firstServerSelected : tr.admin.firstServerPick}
                      </span>
                      <span className="text-sm font-bold leading-snug sm:text-base">{nameOf(s)}</span>
                    </button>
                  );
                })}
              </div>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                className="mt-4 min-h-[56px] text-base"
                disabled={isFirebaseConfigured && saving}
                onClick={() =>
                  void run({
                    ...st,
                    started: true,
                    startedAt: st.startedAt ?? currentMs(),
                  })
                }
              >
                {tr.admin.startMatch}
              </Button>
            </Card>
          )}

          {/* Active Live Scoring: One-Handed Thumb Zone */}
          {live && !st.manual && (
            <section aria-label={tr.admin.pointsAria} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                {(["a", "b"] as Side[]).map((s) => {
                  const isSideA = s === "a";
                  const flagged = v.callout?.sides.includes(s);
                  const isGameBall = flagged && v.callout?.kind === "gameBall";
                  const isHope = flagged && v.callout?.kind === "hope";
                  const isServing = v.server === s;
                  const flash = lastTap === s;

                  const padClass = isSideA
                    ? isGameBall
                      ? "bg-volt text-bg ring-2 ring-ember ring-offset-2 ring-offset-bg"
                      : "bg-volt text-bg hover:brightness-105"
                    : isGameBall
                      ? "border-2 border-ember bg-ember-soft text-fg hover:bg-ember/20"
                      : isHope
                        ? "border-2 border-fg/70 bg-surface-2 text-fg hover:bg-white/[0.12]"
                        : "border-2 border-line-strong bg-surface-2 text-fg hover:border-fg/45 hover:bg-white/[0.08]";

                  return (
                    <button
                      key={s}
                      type="button"
                      aria-label={tr.admin.pointAria(nameOf(s))}
                      disabled={isFirebaseConfigured && saving}
                      onClick={() => rally(s)}
                      className={`relative flex min-h-[148px] cursor-pointer touch-manipulation select-none flex-col items-center justify-between rounded-3xl px-3 py-4 text-center transition active:scale-[0.97] disabled:opacity-60 sm:min-h-[180px] sm:py-5 ${padClass} ${
                        flash ? "brightness-110" : ""
                      }`}
                    >
                      <span
                        className={`flex min-h-[1.5rem] items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold leading-none ${
                          isSideA
                            ? "bg-bg/15 text-bg"
                            : isGameBall
                              ? "bg-ember text-bg"
                              : "bg-white/10 text-fg/90"
                        }`}
                      >
                        {isServing ? tr.admin.servingBadge : isSideA ? tr.admin.pairA : tr.admin.pairB}
                      </span>

                      <span className="my-1 block text-5xl font-black leading-none tracking-tight sm:text-6xl">
                        +1
                      </span>

                      <span className="line-clamp-2 text-sm font-bold leading-snug sm:text-base">
                        {nameOf(s)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <Button
                variant="outline"
                size="lg"
                fullWidth
                className="min-h-[52px] border-line-strong bg-surface"
                onClick={undo}
                disabled={!st.events || (isFirebaseConfigured && saving)}
              >
                {tr.admin.undo}
              </Button>
            </section>
          )}

          {/* Match Finished Card */}
          {done && (
            <Card variant="volt" padding="md" className="card-specular card-specular-live rounded-2xl">
              <p className="text-lg font-extrabold text-volt">
                {tr.admin.matchFinished(winnerDisplay)}
              </p>
              <p className="mb-4 mt-1 text-sm text-muted">{tr.admin.matchFinishedHint}</p>
              <div className="flex flex-wrap gap-2.5">
                {st.manual ? (
                  <Button
                    variant="outline"
                    size="lg"
                    className="flex-1 bg-bg/50 sm:flex-initial"
                    onClick={() => void run({ ...st, manual: null })}
                  >
                    {tr.admin.clearManual}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="lg"
                    className="flex-1 bg-bg/50 sm:flex-initial"
                    onClick={undo}
                  >
                    {tr.admin.undo}
                  </Button>
                )}
                <Link
                  href="/admin"
                  className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-volt px-5 text-sm font-bold text-bg transition hover:brightness-105"
                >
                  {tr.admin.backToControl}
                </Link>
              </div>
            </Card>
          )}

          {/* Status row + Compact Rally Tape */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <PushStatusPill state={pushState} configured={isFirebaseConfigured} />
              {saving && isFirebaseConfigured && (
                <span className="text-xs font-medium text-muted">{tr.admin.saving}</span>
              )}
            </div>
            {(live || done || st.events.length > 0 || st.manual) && (
              <RallyTape
                events={st.events}
                firstServer={st.firstServer}
                nameA={nameOf("a")}
                nameB={nameOf("b")}
                isManual={!!st.manual}
              />
            )}
          </div>
        </>
      )}

      {/* Reschedule / Postpone Panel (works for both group matches and TBD knockouts) */}
      <ReschedulePanel
        match={v}
        nextOnDay={nextOnDay}
        onSaveMatch={save}
        onError={setErr}
      />

      {/* Collapsible Knockout Team Override + Reset Teams */}
      {v.def.stage !== "group" && (
        <details open={!v.canScore} className="rounded-2xl border border-line bg-surface p-4">
          <summary className="min-h-[44px] cursor-pointer content-center text-sm font-bold">
            {tr.admin.knockoutTeamTitle}
          </summary>
          <p className="mb-3 mt-1 text-xs leading-relaxed text-muted">
            {tr.admin.knockoutTeamHint}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["a", "b"] as Side[]).map((s) => (
              <label key={s} className="block space-y-1.5 text-xs font-semibold text-muted">
                <span>{s === "a" ? tr.admin.firstPair : tr.admin.secondPair}</span>
                <select
                  aria-label={s === "a" ? tr.admin.firstPairAria : tr.admin.secondPairAria}
                  className="min-h-[48px] w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-fg"
                  value={(s === "a" ? st.teamA : st.teamB) ?? ""}
                  onChange={(e) =>
                    void run({ ...st, [s === "a" ? "teamA" : "teamB"]: e.target.value || null })
                  }
                >
                  <option value="">{tr.admin.autoOption(placeholderOf(s))}</option>
                  {TEAMS.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {lang === "en" ? tm.en : tm.bn}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-end border-t border-line pt-3">
            <GuardedReset
              label={tr.admin.resetTeams}
              confirmLabel={tr.admin.resetTeamsConfirm}
              cancelLabel={tr.admin.cancel}
              disabled={!hasTeamOverrides || (isFirebaseConfigured && saving)}
              onConfirm={() => void run({ ...st, teamA: null, teamB: null })}
            />
          </div>
        </details>
      )}

      {/* Collapsible Manual Final Score */}
      {v.canScore && !done && (
        <details className="rounded-2xl border border-line bg-surface p-4">
          <summary className="min-h-[44px] cursor-pointer content-center text-sm font-bold">
            {tr.admin.manualSummary}
          </summary>
          <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-end gap-2.5 sm:max-w-md">
            <label htmlFor="manual-score-a" className="block space-y-1.5">
              <span className="block truncate text-xs font-semibold text-muted">
                {tr.admin.scoreLabel(nameOf("a"))}
              </span>
              <input
                id="manual-score-a"
                inputMode="numeric"
                aria-label={tr.admin.scoreLabel(nameOf("a"))}
                value={ma}
                onChange={(e) => setMa(e.target.value)}
                placeholder={digits(15)}
                className="min-h-[48px] w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-center text-base font-bold tabular-nums text-fg"
              />
            </label>
            <span className="pb-3 text-lg font-bold text-muted">–</span>
            <label htmlFor="manual-score-b" className="block space-y-1.5">
              <span className="block truncate text-xs font-semibold text-muted">
                {tr.admin.scoreLabel(nameOf("b"))}
              </span>
              <input
                id="manual-score-b"
                inputMode="numeric"
                aria-label={tr.admin.scoreLabel(nameOf("b"))}
                value={mb}
                onChange={(e) => setMb(e.target.value)}
                placeholder={`${digits(0)}–${digits(13)}`}
                className="min-h-[48px] w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-center text-base font-bold tabular-nums text-fg"
              />
            </label>
          </div>
          <Button variant="secondary" size="md" className="mt-3" onClick={saveManual}>
            {tr.admin.save}
          </Button>
        </details>
      )}

      {/* Guarded Two-Step Match Reset (preserves schedule/team overrides) */}
      {v.canScore && (live || done) && (
        <div className="flex justify-start border-t border-line pt-3">
          <GuardedReset
            label={tr.admin.resetMatch}
            confirmLabel={tr.admin.confirmReset}
            cancelLabel={tr.admin.cancel}
            onConfirm={() =>
              void run({
                ...emptyState(),
                teamA: st.teamA,
                teamB: st.teamB,
                dateOverride: st.dateOverride ?? null,
                timeOverride: st.timeOverride ?? null,
                postponed: st.postponed === true,
              })
            }
          />
        </div>
      )}

      {err && (
        <div role="alert">
          <Card variant="ember" padding="sm" className="rounded-xl text-sm">
            {err}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function AdminMatchPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <AdminGate>
      <Scorer id={id} />
    </AdminGate>
  );
}
