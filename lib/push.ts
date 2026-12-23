import { DAYS, MATCH_GAP_MINUTES, MATCH_MINUTES, TBD_DAY, TZ_OFFSET } from "./config";
import { bn, timeBn } from "./format";
import { calloutOf, initialGame, replay } from "./rules";
import { MATCHES, TEAM_BY_ID } from "./seed";
import type { MatchDef, MatchState, Side } from "./types";

export type PushMilestone = "start" | "hope" | "gameBall" | "final";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
  icon: string;
}

export interface NotifyRequestBody {
  matchId: string;
  matchNo: number;
  milestone: PushMilestone;
  teamABn: string;
  teamAEn: string;
  teamBBn: string;
  teamBEn: string;
  scoreA: number;
  scoreB: number;
  leaderSide?: Side | null;
  winnerSide?: Side | null;
}

export const MATCH_ID_RE = /^[A-Za-z0-9_-]{1,32}$/;

const ALLOWED_PUSH_HOST_SUFFIXES = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
  "wns.windows.com",
];

/** Restrict outbound Web Push calls to HTTPS endpoints on standard push services. */
export function isSafePushEndpoint(raw: string): boolean {
  if (typeof raw !== "string" || raw.length < 16 || raw.length > 1024) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
  } catch {
    return false;
  }
}

export function isPushMilestone(value: unknown): value is PushMilestone {
  return value === "start" || value === "hope" || value === "gameBall" || value === "final";
}

/**
 * Detect whether a match state transition crosses a key alert milestone.
 * Only fires going forward — never on undo, reset, or ordinary rallies.
 */
export function detectMilestone(prev: MatchState | null, next: MatchState): PushMilestone | null {
  if (!prev?.manual && next.manual) return "final";

  const prevGame = prev ? replay(prev.events) : initialGame();
  const nextGame = replay(next.events);

  if (nextGame.rallies <= prevGame.rallies) return null;

  if (!prevGame.winner && nextGame.winner !== null) return "final";

  const prevCallout = calloutOf(prevGame);
  const nextCallout = calloutOf(nextGame);

  if (nextCallout?.kind === "gameBall" && prevCallout?.kind !== "gameBall") {
    return "gameBall";
  }

  // Only fire Hope Ball when a side climbs up to 13, not when a 14 drops back to 13.
  if (
    nextCallout?.kind === "hope" &&
    prevCallout?.kind !== "hope" &&
    Math.max(nextGame.a, nextGame.b) > Math.max(prevGame.a, prevGame.b)
  ) {
    return "hope";
  }

  if (prevGame.rallies === 0 && nextGame.rallies === 1) {
    return "start";
  }

  return null;
}

function safeName(primary: string, fallback: string): string {
  const trimmed = primary.trim();
  return trimmed || fallback;
}

/**
 * Build a concise bilingual (Bengali + English) lock-screen push payload.
 */
export function buildNotificationPayload(input: NotifyRequestBody): PushPayload {
  const teamA = safeName(input.teamABn, safeName(input.teamAEn, "Team A"));
  const teamB = safeName(input.teamBBn, safeName(input.teamBEn, "Team B"));
  const vsLine = `${teamA} বনাম ${teamB}`;
  const scoreBn = `${bn(input.scoreA)}–${bn(input.scoreB)}`;
  const scoreEn = `${input.scoreA}-${input.scoreB}`;
  const matchLabel = `ম্যাচ ${bn(input.matchNo)} / M${input.matchNo}`;
  const url = MATCH_ID_RE.test(input.matchId) ? `/match/${input.matchId}` : "/";
  const tag = `sbt-${MATCH_ID_RE.test(input.matchId) ? input.matchId : "match"}-${input.milestone}`;
  const icon = "/icon.svg";

  const sideName = (side: Side | null | undefined) =>
    side === "a" ? teamA : side === "b" ? teamB : "";

  switch (input.milestone) {
    case "start":
      return {
        title: `ম্যাচ শুরু · Match Live`,
        body: `${matchLabel}: ${vsLine}`,
        url,
        tag,
        icon,
      };
    case "hope": {
      const leader = sideName(input.leaderSide);
      return {
        title: `হোপ বল (১৩) · Hope Ball`,
        body: leader
          ? `${leader} — ${scoreBn} (${scoreEn}) · ${vsLine}`
          : `${matchLabel}: ${scoreBn} (${scoreEn}) · ${vsLine}`,
        url,
        tag,
        icon,
      };
    }
    case "gameBall": {
      const leader = sideName(input.leaderSide);
      return {
        title: `গেম বল (১৪) · Game Ball`,
        body: leader
          ? `${leader} — ${scoreBn} (${scoreEn}) · ${vsLine}`
          : `${matchLabel}: ${scoreBn} (${scoreEn}) · ${vsLine}`,
        url,
        tag,
        icon,
      };
    }
    case "final": {
      const winner = sideName(input.winnerSide);
      return {
        title: `ম্যাচ শেষ · Match Final`,
        body: winner
          ? `${winner} বিজয়ী! ${scoreBn} (${scoreEn}) · ${vsLine}`
          : `${matchLabel}: ${scoreBn} (${scoreEn}) · ${vsLine}`,
        url,
        tag,
        icon,
      };
    }
  }
}

/**
 * Convert a base64url VAPID public key to a Uint8Array suitable for PushManager.subscribe.
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

const DHAKA_OFFSET_MS = 6 * 3600_000;
const SCHEDULED_DAY_SET = new Set<string>(DAYS.map((d) => d.date));

/** Current calendar date (YYYY-MM-DD) in Asia/Dhaka (UTC+6). */
export function getDhakaDateKey(nowMs: number): string {
  return new Date(nowMs + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
}

/** True only for explicit tournament match dates configured in lib/config.ts DAYS. */
export function isScheduledTournamentDay(day: string): boolean {
  return day !== TBD_DAY && SCHEDULED_DAY_SET.has(day);
}

/** Resolve scheduled start epoch ms strictly from lib/config.ts DAYS (null for TBD/non-DAYS). */
export function scheduledStartMs(def: MatchDef): number | null {
  if (!isScheduledTournamentDay(def.day)) return null;
  const day = DAYS.find((d) => d.date === def.day);
  if (!day) return null;
  return (
    Date.parse(`${def.day}T${day.start}:00${TZ_OFFSET}`) +
    (def.slot - 1) * (MATCH_MINUTES + MATCH_GAP_MINUTES) * 60_000
  );
}

/** Format epoch ms as English 12-hour Dhaka time (e.g. "9:00 PM"). */
function timeEnDhaka(ms: number): string {
  const d = new Date(ms + DHAKA_OFFSET_MS);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function teamPairLabel(def: MatchDef, lang: "bn" | "en"): string {
  const a = def.teamA ? TEAM_BY_ID[def.teamA] : null;
  const b = def.teamB ? TEAM_BY_ID[def.teamB] : null;
  const nameA = a ? (lang === "bn" ? a.bn : a.en) : "TBD";
  const nameB = b ? (lang === "bn" ? b.bn : b.en) : "TBD";
  return lang === "bn" ? `${nameA} বনাম ${nameB}` : `${nameA} vs ${nameB}`;
}

/**
 * Group-stage matches scheduled strictly on the current Asia/Dhaka date from DAYS.
 * Rest days (e.g. Thu Dec 24) and TBD_DAY knockouts return an empty list.
 */
export function getMorningMatches(nowMs: number, matches: MatchDef[] = MATCHES): MatchDef[] {
  const dhakaDate = getDhakaDateKey(nowMs);
  if (!isScheduledTournamentDay(dhakaDate)) return [];
  return matches
    .filter(
      (def) =>
        def.stage === "group" &&
        def.day === dhakaDate &&
        isScheduledTournamentDay(def.day) &&
        scheduledStartMs(def) !== null,
    )
    .sort((a, b) => a.slot - b.slot);
}

export interface PrematchMatch {
  def: MatchDef;
  startsAt: number;
  minutesAway: number;
}

/**
 * Scheduled matches (excluding TBD_DAY and dates outside DAYS) starting in [minMinutes, maxMinutes].
 */
export function getPrematchMatches(
  nowMs: number,
  matches: MatchDef[] = MATCHES,
  minMinutes = 25,
  maxMinutes = 35,
): PrematchMatch[] {
  const hits: PrematchMatch[] = [];
  for (const def of matches) {
    const startsAt = scheduledStartMs(def);
    if (startsAt === null) continue;
    const diffMinutes = (startsAt - nowMs) / 60_000;
    if (diffMinutes >= minMinutes && diffMinutes <= maxMinutes) {
      hits.push({ def, startsAt, minutesAway: Math.round(diffMinutes) });
    }
  }
  return hits.sort((a, b) => a.startsAt - b.startsAt);
}

/** Build the 10:00 AM Asia/Dhaka bilingual daily summary notification payload. */
export function buildMorningSummaryPayload(dhakaDate: string, matches: MatchDef[]): PushPayload {
  const countBn = bn(matches.length);
  const firstStart = matches.length > 0 ? scheduledStartMs(matches[0]) : null;
  const startHint =
    firstStart !== null ? `${timeBn(firstStart)} (${timeEnDhaka(firstStart)})` : "";
  const lines = matches.map((def) => {
    const startsAt = scheduledStartMs(def);
    const tLabel = startsAt !== null ? timeEnDhaka(startsAt) : "TBD";
    return `M${def.no} ${tLabel}: ${teamPairLabel(def, "bn")}`;
  });

  return {
    title: `আজকের ${countBn}টি ম্যাচ · ${matches.length} Matches Today`,
    body: startHint
      ? `শুরু ${startHint} · ${lines.join(" | ")}`
      : lines.join(" | "),
    url: "/schedule",
    tag: `sbt-morning-${dhakaDate}`,
    icon: "/icon.svg",
  };
}

/** Build a bilingual "Starts in ~30 min" notification payload for a scheduled match. */
export function buildPrematchPayload(match: PrematchMatch): PushPayload {
  const { def, startsAt, minutesAway } = match;
  const url = MATCH_ID_RE.test(def.id) ? `/match/${def.id}` : "/schedule";
  const timeLabel = `${timeBn(startsAt)} (${timeEnDhaka(startsAt)})`;
  return {
    title: `${bn(minutesAway)} মিনিটে ম্যাচ ${bn(def.no)} · Starts in ${minutesAway} min`,
    body: `${teamPairLabel(def, "bn")} · ${teamPairLabel(def, "en")} · ${timeLabel}`,
    url,
    tag: `sbt-prematch-${def.id}`,
    icon: "/icon.svg",
  };
}
