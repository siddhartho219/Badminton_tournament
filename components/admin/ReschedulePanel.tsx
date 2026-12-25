"use client";

import { useState } from "react";
import { GuardedReset } from "@/components/admin/GuardedReset";
import { Badge, Button } from "@/components/ui";
import { TBD_DAY } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { formatTimeHHmmDhaka } from "@/lib/schedule-helpers";
import type { MatchView } from "@/lib/tournament";
import type { MatchState } from "@/lib/types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface ReschedulePanelProps {
  match: MatchView;
  nextOnDay: MatchView | null;
  onSaveMatch: (matchId: string, next: MatchState) => Promise<void>;
  onError: (msg: string | null) => void;
}

/**
 * Collapsible schedule/postpone panel for /admin/match/[id].
 * Works for both scheduled group matches and TBD knockout matches (M13–M15),
 * and offers 3 quick actions for the next match on the same day when postponing.
 */
export function ReschedulePanel({ match, nextOnDay, onSaveMatch, onError }: ReschedulePanelProps) {
  const { tr, digits, formatDate, formatTime, dayName, teamText } = useI18n();
  const st = match.state;

  const baseDate = st.dateOverride ?? (match.def.day !== TBD_DAY ? match.def.day : "");
  const baseTime =
    st.timeOverride ?? (match.startsAt !== null ? formatTimeHHmmDhaka(match.startsAt) : "");
  const basePostponed = st.postponed === true;

  const baseNextDate = nextOnDay
    ? nextOnDay.state.dateOverride ?? (nextOnDay.def.day !== TBD_DAY ? nextOnDay.def.day : "")
    : "";
  const baseNextTime = nextOnDay
    ? nextOnDay.state.timeOverride ??
      (nextOnDay.startsAt !== null ? formatTimeHHmmDhaka(nextOnDay.startsAt) : "")
    : "";

  // Nullable draft state so external snapshot updates reflect immediately without effects.
  const [draftDate, setDraftDate] = useState<string | null>(null);
  const [draftTime, setDraftTime] = useState<string | null>(null);
  const [draftPostponed, setDraftPostponed] = useState<boolean | null>(null);
  const [showCustomNext, setShowCustomNext] = useState(false);
  const [draftNextDate, setDraftNextDate] = useState<string | null>(null);
  const [draftNextTime, setDraftNextTime] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const dateVal = draftDate ?? baseDate;
  const timeVal = draftTime ?? baseTime;
  const postponed = draftPostponed ?? basePostponed;
  const nextDateVal = draftNextDate ?? baseNextDate;
  const nextTimeVal = draftNextTime ?? baseNextTime;

  const resetDrafts = () => {
    setDraftDate(null);
    setDraftTime(null);
    setDraftPostponed(null);
  };

  const resetNextDrafts = () => {
    setDraftNextDate(null);
    setDraftNextTime(null);
  };

  const currentSummary = () => {
    if (match.effectiveDay === TBD_DAY) return tr.status.tbdFull;
    const dLabel = `${dayName(match.effectiveDay)} · ${formatDate(match.effectiveDay)}`;
    return match.startsAt !== null ? `${dLabel}, ${formatTime(match.startsAt)}` : dLabel;
  };

  const originalSummary = () => {
    if (match.def.day === TBD_DAY || match.originalStartsAt === null) return tr.status.tbdFull;
    return `${dayName(match.def.day)} · ${formatDate(match.def.day)}, ${formatTime(match.originalStartsAt)}`;
  };

  const actualStartSummary = () => {
    if (match.startedAt !== null) return formatTime(match.startedAt);
    return match.status === "scheduled" ? tr.matchMeta.notStartedYet : tr.matchMeta.notRecorded;
  };

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleSave = async () => {
    const trimmedDate = dateVal.trim();
    const trimmedTime = timeVal.trim();
    if (trimmedDate && !DATE_RE.test(trimmedDate)) {
      onError(tr.admin.rescheduleInvalidDate);
      return;
    }
    onError(null);
    setBusy(true);
    try {
      await onSaveMatch(match.def.id, {
        ...st,
        dateOverride: trimmedDate || null,
        timeOverride: trimmedDate ? trimmedTime || null : null,
        postponed,
      });
      resetDrafts();
      flash(tr.admin.rescheduleSaved);
    } catch (e) {
      onError(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    onError(null);
    setBusy(true);
    try {
      await onSaveMatch(match.def.id, {
        ...st,
        dateOverride: null,
        timeOverride: null,
        postponed: false,
      });
      resetDrafts();
      flash(tr.admin.rescheduleCleared);
    } catch (e) {
      onError(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  // Quick action 1: Swap current match with next scheduled match on the same day.
  const handleSwapWithNext = async () => {
    if (!nextOnDay) return;
    onError(null);
    setBusy(true);
    try {
      const curDate = match.effectiveDay !== TBD_DAY ? match.effectiveDay : null;
      const curTime = match.startsAt !== null ? formatTimeHHmmDhaka(match.startsAt) : st.timeOverride ?? null;
      const nxtDate = nextOnDay.effectiveDay !== TBD_DAY ? nextOnDay.effectiveDay : curDate;
      const nxtTime =
        nextOnDay.startsAt !== null
          ? formatTimeHHmmDhaka(nextOnDay.startsAt)
          : nextOnDay.state.timeOverride ?? null;

      await onSaveMatch(match.def.id, {
        ...st,
        dateOverride: nxtDate,
        timeOverride: nxtTime,
        postponed: true,
      });
      await onSaveMatch(nextOnDay.def.id, {
        ...nextOnDay.state,
        dateOverride: curDate,
        timeOverride: curTime,
      });
      resetDrafts();
      resetNextDrafts();
      flash(tr.admin.rescheduleSaved);
    } catch (e) {
      onError(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  // Quick action 2: Pull next match forward to this match's current slot and mark this match postponed.
  const handlePullForward = async () => {
    if (!nextOnDay) return;
    onError(null);
    setBusy(true);
    try {
      const curDate = match.effectiveDay !== TBD_DAY ? match.effectiveDay : null;
      const curTime = match.startsAt !== null ? formatTimeHHmmDhaka(match.startsAt) : st.timeOverride ?? null;

      const trimmedDate = dateVal.trim();
      const trimmedTime = timeVal.trim();
      const movedSelf =
        trimmedDate && DATE_RE.test(trimmedDate) && (trimmedDate !== curDate || (trimmedTime && trimmedTime !== curTime));

      await onSaveMatch(match.def.id, {
        ...st,
        dateOverride: movedSelf ? trimmedDate : st.dateOverride ?? null,
        timeOverride: movedSelf ? trimmedTime || null : st.timeOverride ?? null,
        postponed: true,
      });
      await onSaveMatch(nextOnDay.def.id, {
        ...nextOnDay.state,
        dateOverride: curDate,
        timeOverride: curTime,
      });
      resetDrafts();
      resetNextDrafts();
      flash(tr.admin.rescheduleSaved);
    } catch (e) {
      onError(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  // Quick action 3: Apply custom date/time directly to next match on the same day.
  const handleSaveCustomNext = async () => {
    if (!nextOnDay) return;
    const trimmedDate = nextDateVal.trim();
    const trimmedTime = nextTimeVal.trim();
    if (trimmedDate && !DATE_RE.test(trimmedDate)) {
      onError(tr.admin.rescheduleInvalidDate);
      return;
    }
    onError(null);
    setBusy(true);
    try {
      await onSaveMatch(nextOnDay.def.id, {
        ...nextOnDay.state,
        dateOverride: trimmedDate || null,
        timeOverride: trimmedDate ? trimmedTime || null : null,
      });
      resetNextDrafts();
      setShowCustomNext(false);
      flash(tr.admin.rescheduleSaved);
    } catch (e) {
      onError(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const nextNameA = nextOnDay ? teamText(nextOnDay.teamA, nextOnDay.placeholderA, nextOnDay.def, "a") : "";
  const nextNameB = nextOnDay ? teamText(nextOnDay.teamB, nextOnDay.placeholderB, nextOnDay.def, "b") : "";

  return (
    <details className="rounded-2xl border border-line bg-surface p-4">
      <summary className="flex min-h-[44px] cursor-pointer flex-wrap items-center justify-between gap-2 text-sm font-bold">
        <span>{tr.admin.rescheduleTitle}</span>
        <span className="flex items-center gap-2">
          {match.isPostponed && (
            <Badge variant="status" status="tie">
              {tr.status.postponed}
            </Badge>
          )}
          <span className="text-xs font-medium text-muted tabular-nums">
            {currentSummary()}
          </span>
        </span>
      </summary>

      <div className="mt-3 space-y-4 border-t border-line pt-3">
        <p className="text-xs leading-relaxed text-muted">
          {tr.admin.rescheduleHint}
        </p>

        <div className="grid gap-2 rounded-2xl border border-line bg-surface-2/50 p-3 text-xs sm:grid-cols-3">
          <div>
            <span className="block text-[11px] text-muted">{tr.admin.rescheduleCurrent}</span>
            <span className="mt-0.5 block font-semibold text-fg tabular-nums">{currentSummary()}</span>
          </div>
          <div>
            <span className="block text-[11px] text-muted">{tr.matchMeta.originalDeclared}</span>
            <span
              className={`mt-0.5 block font-semibold tabular-nums ${
                match.hasTimeOrDateOverride ? "text-muted line-through" : "text-fg"
              }`}
            >
              {originalSummary()}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-muted">{tr.matchMeta.actualStarted}</span>
            <span className="mt-0.5 block font-semibold text-fg tabular-nums">
              {actualStartSummary()}
            </span>
          </div>
        </div>

        {/* Date + Time Pickers */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs font-semibold text-muted">
            <span>{tr.admin.rescheduleDate}</span>
            <input
              type="date"
              value={dateVal}
              onChange={(e) => setDraftDate(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-fg tabular-nums [color-scheme:dark]"
            />
          </label>
          <label className="block space-y-1.5 text-xs font-semibold text-muted">
            <span>{tr.admin.rescheduleTime}</span>
            <input
              type="time"
              value={timeVal}
              onChange={(e) => setDraftTime(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-fg tabular-nums [color-scheme:dark]"
            />
          </label>
        </div>

        {/* Postponed checkbox */}
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-medium text-fg">
          <input
            type="checkbox"
            checked={postponed}
            onChange={(e) => setDraftPostponed(e.target.checked)}
            className="size-4 accent-ember"
          />
          <span>{tr.admin.reschedulePostponedToggle}</span>
        </label>

        {/* Save & Clear actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="md" disabled={busy} onClick={() => void handleSave()}>
            {tr.admin.rescheduleSave}
          </Button>
          {match.hasScheduleOverride && (
            <GuardedReset
              label={tr.admin.rescheduleClear}
              confirmLabel={tr.admin.rescheduleClearConfirm}
              cancelLabel={tr.admin.cancel}
              disabled={busy}
              onConfirm={() => void handleClear()}
            />
          )}
          {feedback && (
            <span aria-live="polite" className="text-xs font-semibold text-volt">
              {feedback}
            </span>
          )}
        </div>

        {/* 3 Quick Actions for Next Match on the Same Day */}
        {match.effectiveDay !== TBD_DAY && match.status !== "done" && (
          <div className="space-y-2.5 rounded-2xl border border-line bg-surface-2/60 p-3.5">
            {nextOnDay ? (
              <>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-fg">
                    {tr.admin.rescheduleNextTitle(nextOnDay.def.no, nextNameA, nextNameB)}
                  </p>
                  <p className="text-xs text-muted">{tr.admin.rescheduleNextHint}</p>
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSwapWithNext()}
                    className="flex min-h-[56px] cursor-pointer flex-col items-start justify-center rounded-xl border border-line-strong bg-surface px-3 py-2 text-left transition hover:border-volt-line/60 hover:bg-volt-soft/30 disabled:opacity-50"
                  >
                    <span className="text-xs font-bold text-fg">{tr.admin.rescheduleSwap}</span>
                    <span className="mt-0.5 text-[11px] leading-snug text-muted">
                      {tr.admin.rescheduleSwapDesc}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handlePullForward()}
                    className="flex min-h-[56px] cursor-pointer flex-col items-start justify-center rounded-xl border border-line-strong bg-surface px-3 py-2 text-left transition hover:border-volt-line/60 hover:bg-volt-soft/30 disabled:opacity-50"
                  >
                    <span className="text-xs font-bold text-fg">{tr.admin.reschedulePullForward}</span>
                    <span className="mt-0.5 text-[11px] leading-snug text-muted">
                      {tr.admin.reschedulePullForwardDesc}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    aria-expanded={showCustomNext}
                    onClick={() => setShowCustomNext((v) => !v)}
                    className={`flex min-h-[56px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition disabled:opacity-50 ${
                      showCustomNext
                        ? "border-volt-line bg-volt-soft/40 text-volt"
                        : "border-line-strong bg-surface text-fg hover:border-volt-line/60"
                    }`}
                  >
                    <span className="text-xs font-bold">{tr.admin.rescheduleCustomNext}</span>
                    <span className="mt-0.5 text-[11px] leading-snug text-muted tabular-nums">
                      {digits(nextOnDay.def.no)} ·{" "}
                      {nextOnDay.startsAt !== null ? formatTime(nextOnDay.startsAt) : tr.status.tbd}
                    </span>
                  </button>
                </div>

                {showCustomNext && (
                  <div className="space-y-2.5 border-t border-line pt-3">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className="block space-y-1 text-xs font-semibold text-muted">
                        <span>{tr.admin.rescheduleDate}</span>
                        <input
                          type="date"
                          value={nextDateVal}
                          onChange={(e) => setDraftNextDate(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 py-1.5 text-sm text-fg tabular-nums [color-scheme:dark]"
                        />
                      </label>
                      <label className="block space-y-1 text-xs font-semibold text-muted">
                        <span>{tr.admin.rescheduleTime}</span>
                        <input
                          type="time"
                          value={nextTimeVal}
                          onChange={(e) => setDraftNextTime(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 py-1.5 text-sm text-fg tabular-nums [color-scheme:dark]"
                        />
                      </label>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleSaveCustomNext()}
                    >
                      {tr.admin.rescheduleApplyCustomNext}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-muted">{tr.admin.rescheduleNoNext}</p>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
