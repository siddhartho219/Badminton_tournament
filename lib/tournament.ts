import { DAYS, MATCH_GAP_MINUTES, MATCH_MINUTES, TBD_DAY, TZ_OFFSET } from "./config";
import { calloutOf, replay, serverOf, type Callout } from "./rules";
import { MATCHES, TEAM_BY_ID, TEAMS } from "./seed";
import { computeStandings, type Result, type Row } from "./standings";
import { emptyState, type GroupId, type MatchDef, type MatchState, type Side, type SlotSource, type Status, type Team } from "./types";

export interface MatchView {
  def: MatchDef;
  state: MatchState;
  teamA: Team | null;
  teamB: Team | null;
  placeholderA: string;
  placeholderB: string;
  status: Status;
  score: { a: number; b: number };
  winner: Side | null;
  winnerTeam: Team | null;
  loserTeam: Team | null;
  server: Side | null;
  callout: Callout;
  effectiveDay: string;
  startsAt: number | null; // epoch ms, or null when date/time is TBD
  originalStartsAt: number | null; // epoch ms from static seed def, or null for TBD
  startedAt: number | null; // actual start Unix ms when recorded (never invented)
  isPostponed: boolean;
  hasTimeOrDateOverride: boolean;
  hasScheduleOverride: boolean;
  canScore: boolean;
}

export interface Tournament {
  views: MatchView[];
  byId: Record<string, MatchView>;
  standings: Record<GroupId, Row[]>;
  groupDone: Record<GroupId, boolean>;
  live: MatchView | null;
  next: MatchView | null;
  champion: Team | null;
  runnerUp: Team | null;
}

const TIME_OVERRIDE_RE = /^\d{2}:\d{2}$/;

/** Effective match date: organizer override takes precedence over static seed date. */
export function effectiveDayOf(def: MatchDef, state?: Pick<MatchState, "dateOverride">): string {
  return state?.dateOverride ? state.dateOverride : def.day;
}

export function startsAtOf(
  def: MatchDef,
  state?: Pick<MatchState, "dateOverride" | "timeOverride">,
): number | null {
  const effectiveDay = effectiveDayOf(def, state);
  if (!effectiveDay || effectiveDay === TBD_DAY) return null;

  if (state?.timeOverride && TIME_OVERRIDE_RE.test(state.timeOverride)) {
    const parsed = Date.parse(`${effectiveDay}T${state.timeOverride}:00${TZ_OFFSET}`);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const day = DAYS.find((d) => d.date === effectiveDay);
  if (!day) return null;
  return Date.parse(`${effectiveDay}T${day.start}:00${TZ_OFFSET}`) + (def.slot - 1) * (MATCH_MINUTES + MATCH_GAP_MINUTES) * 60_000;
}

function placeholderFor(src: SlotSource): string {
  if (src.kind === "rank") return `গ্রুপ ${src.group} · ${src.rank === 1 ? "১ম" : "২য়"}`;
  const no = Number(src.match.slice(1));
  return `ম্যাচ ${no.toString().replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d])}-এর বিজয়ী`;
}

export function buildTournament(states: Record<string, MatchState | undefined>): Tournament {
  const groups: GroupId[] = ["A", "B"];
  const byId: Record<string, MatchView> = {};

  const derive = (def: MatchDef, teamA: Team | null, teamB: Team | null, pa: string, pb: string): MatchView => {
    const state = states[def.id] ?? emptyState();
    const game = replay(state.events);
    let score = { a: game.a, b: game.b };
    let winner: Side | null = game.winner;
    if (state.manual) {
      score = state.manual;
      winner = state.manual.a > state.manual.b ? "a" : "b";
    }
    const status: Status = winner ? "done" : state.started || state.events.length > 0 ? "live" : "scheduled";
    const canScore = !!teamA && !!teamB;
    const effectiveDay = effectiveDayOf(def, state);
    const startsAt = startsAtOf(def, state);
    const originalStartsAt = startsAtOf(def);
    const hasTimeOrDateOverride =
      effectiveDay !== def.day || startsAt !== originalStartsAt;
    return {
      def,
      state,
      teamA,
      teamB,
      placeholderA: pa,
      placeholderB: pb,
      status,
      score,
      winner,
      winnerTeam: winner ? (winner === "a" ? teamA : teamB) : null,
      loserTeam: winner ? (winner === "a" ? teamB : teamA) : null,
      server: status === "live" && !state.manual ? serverOf(state.firstServer, game.rallies) : null,
      callout: state.manual ? null : calloutOf({ ...game }),
      effectiveDay,
      startsAt,
      originalStartsAt,
      startedAt:
        typeof state.startedAt === "number" && Number.isFinite(state.startedAt) && state.startedAt > 0
          ? state.startedAt
          : null,
      isPostponed: state.postponed === true,
      hasTimeOrDateOverride,
      hasScheduleOverride: Boolean(state.dateOverride || state.timeOverride || state.postponed),
      canScore,
    };
  };

  // 1. group matches
  for (const def of MATCHES.filter((m) => m.stage === "group")) {
    byId[def.id] = derive(def, TEAM_BY_ID[def.teamA!], TEAM_BY_ID[def.teamB!], "", "");
  }

  // 2. standings per group (only finished matches count)
  const standings = {} as Record<GroupId, Row[]>;
  const groupDone = {} as Record<GroupId, boolean>;
  for (const gid of groups) {
    const gMatches = MATCHES.filter((m) => m.group === gid).map((m) => byId[m.id]);
    const results: Result[] = gMatches
      .filter((v) => v.status === "done")
      .map((v) => ({ a: v.def.teamA!, b: v.def.teamB!, scoreA: v.score.a, scoreB: v.score.b }));
    standings[gid] = computeStandings(
      TEAMS.filter((t) => t.group === gid).map((t) => t.id),
      results,
    );
    groupDone[gid] = gMatches.every((v) => v.status === "done");
  }

  // 3. knockout slots (override > auto-resolved > placeholder)
  const resolve = (src: SlotSource): Team | null => {
    if (src.kind === "rank") {
      const rows = standings[src.group];
      const settled = groupDone[src.group] && !rows[0].tiedWithNext && !rows[1].tiedWithNext;
      return settled ? TEAM_BY_ID[rows[src.rank - 1].teamId] : null;
    }
    return byId[src.match]?.winnerTeam ?? null;
  };

  for (const def of MATCHES.filter((m) => m.stage !== "group")) {
    const st = states[def.id];
    const teamA = (st?.teamA && TEAM_BY_ID[st.teamA]) || resolve(def.from!.a);
    const teamB = (st?.teamB && TEAM_BY_ID[st.teamB]) || resolve(def.from!.b);
    byId[def.id] = derive(def, teamA, teamB, placeholderFor(def.from!.a), placeholderFor(def.from!.b));
  }

  const views = MATCHES.map((m) => byId[m.id]);
  const live = views.find((v) => v.status === "live") ?? null;

  const byEffectiveSchedule = (a: MatchView, b: MatchView): number => {
    const aTbd = !a.effectiveDay || a.effectiveDay === TBD_DAY;
    const bTbd = !b.effectiveDay || b.effectiveDay === TBD_DAY;
    if (aTbd !== bTbd) return aTbd ? 1 : -1;
    if (aTbd && bTbd) return a.def.no - b.def.no;

    const ta = a.startsAt ?? Date.parse(`${a.effectiveDay}T23:59:59${TZ_OFFSET}`);
    const tb = b.startsAt ?? Date.parse(`${b.effectiveDay}T23:59:59${TZ_OFFSET}`);
    if (ta !== tb) return ta - tb;
    return a.def.no - b.def.no;
  };

  const scheduled = views.filter((v) => v.status === "scheduled");
  const activeScheduled = scheduled.filter((v) => !v.isPostponed);
  const candidates = activeScheduled.length > 0 ? activeScheduled : scheduled;
  const next = live ?? [...candidates].sort(byEffectiveSchedule)[0] ?? null;
  const final = byId["M15"];

  return {
    views,
    byId,
    standings,
    groupDone,
    live,
    next,
    champion: final.winnerTeam,
    runnerUp: final.loserTeam,
  };
}
