import { bn } from "./format";
import { calloutOf, initialGame, replay } from "./rules";
import type { MatchState, Side } from "./types";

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
