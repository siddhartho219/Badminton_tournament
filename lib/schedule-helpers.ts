import type { MatchView } from "./tournament";

export type FormResult = "W" | "L";

const DHAKA_OFFSET_MS = 6 * 3600_000;

/** Epoch ms -> "YYYY-MM-DD" in Asia/Dhaka time (UTC+6, no DST). */
export function todayDhaka(ms: number): string {
  const d = new Date(ms + DHAKA_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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
