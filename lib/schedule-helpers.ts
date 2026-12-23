import { DAYS, TBD_DAY } from "./config";
import type { MatchView } from "./tournament";

export type FormResult = "W" | "L";

export interface DayGroup {
  date: string;
  accent: string;
  isCustomDay: boolean;
  matches: MatchView[];
}

export interface GroupedSchedule {
  days: DayGroup[];
  tbd: MatchView[];
}

const DHAKA_OFFSET_MS = 6 * 3600_000;

/** Epoch ms -> "YYYY-MM-DD" in Asia/Dhaka time (UTC+6, no DST). */
export function todayDhaka(ms: number): string {
  const d = new Date(ms + DHAKA_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Epoch ms -> "HH:mm" (24h) in Asia/Dhaka time, suitable for <input type="time">. */
export function formatTimeHHmmDhaka(ms: number): string {
  const d = new Date(ms + DHAKA_OFFSET_MS);
  const h = String(d.getUTCHours()).padStart(2, "0");
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function compareMatchesChrono(a: MatchView, b: MatchView): number {
  const ta = a.startsAt ?? Number.MAX_SAFE_INTEGER;
  const tb = b.startsAt ?? Number.MAX_SAFE_INTEGER;
  if (ta !== tb) return ta - tb;
  if (a.def.slot !== b.def.slot) return a.def.slot - b.def.slot;
  return a.def.no - b.def.no;
}

/**
 * Group matches by effective date (`dateOverride ?? def.day`).
 * Always keeps configured DAYS entries, automatically creates chronologically
 * sorted sections for any custom override dates, and keeps undated matches in `tbd`.
 */
export function groupMatchesByDay(views: readonly MatchView[]): GroupedSchedule {
  const byDate = new Map<string, MatchView[]>();
  const tbd: MatchView[] = [];

  for (const d of DAYS) {
    byDate.set(d.date, []);
  }

  for (const v of views) {
    if (!v.effectiveDay || v.effectiveDay === TBD_DAY) {
      tbd.push(v);
      continue;
    }
    const bucket = byDate.get(v.effectiveDay) ?? [];
    bucket.push(v);
    byDate.set(v.effectiveDay, bucket);
  }

  const days: DayGroup[] = [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, matches]) => {
      const cfg = DAYS.find((d) => d.date === date);
      return {
        date,
        accent: cfg?.accent ?? "var(--color-volt)",
        isCustomDay: !cfg,
        matches: [...matches].sort(compareMatchesChrono),
      };
    });

  return {
    days,
    tbd: [...tbd].sort((a, b) => a.def.no - b.def.no),
  };
}

/** Find the next scheduled match after `current` on the same effective day. */
export function nextMatchOnDay(current: MatchView, views: readonly MatchView[]): MatchView | null {
  if (!current.effectiveDay || current.effectiveDay === TBD_DAY) return null;
  const grouped = groupMatchesByDay(views);
  const day = grouped.days.find((d) => d.date === current.effectiveDay);
  if (!day) return null;
  const idx = day.matches.findIndex((m) => m.def.id === current.def.id);
  if (idx === -1) return null;
  for (let i = idx + 1; i < day.matches.length; i++) {
    if (day.matches[i].status === "scheduled") return day.matches[i];
  }
  return null;
}

/**
 * Chronological W/L form for a team based strictly on completed matches
 * in the provided list (ordered by match number ascending).
 */
export function teamForm(teamId: string, matches: readonly MatchView[]): FormResult[] {
  return [...matches]
    .filter((v) => v.status === "done" && (v.teamA?.id === teamId || v.teamB?.id === teamId) && v.winner !== null)
    .sort((x, y) => x.def.no - y.def.no)
    .map((v) => {
      const side = v.teamA?.id === teamId ? "a" : "b";
      return v.winner === side ? "W" : "L";
    });
}

/** Returns the match id to auto-scroll to on schedule load (live > scheduled > null). */
export function pickScrollTargetMatchId(matches: readonly MatchView[]): string | null {
  const live = matches.find((v) => v.status === "live");
  if (live) return live.def.id;
  const next = matches.find((v) => v.status === "scheduled");
  return next ? next.def.id : null;
}

/**
 * Pure scroll-spy selector: returns the last day section whose top edge
 * has crossed `scrollY + triggerOffset`, or the first day before scrolling.
 */
export function activeDayOnScroll(
  dayOffsets: readonly { date: string; top: number }[],
  scrollY: number,
  triggerOffset = 180,
): string | null {
  if (dayOffsets.length === 0) return null;
  let active = dayOffsets[0].date;
  for (const item of dayOffsets) {
    if (item.top <= scrollY + triggerOffset) {
      active = item.date;
    }
  }
  return active;
}
