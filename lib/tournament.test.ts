import { describe, expect, it } from "vitest";
import { TBD_DAY } from "./config";
import { timeEn } from "./i18n";
import { MATCHES } from "./seed";
import { buildTournament, startsAtOf } from "./tournament";
import { emptyState, type MatchState } from "./types";

const done = (a: number, b: number): MatchState => ({ ...emptyState(), started: true, manual: { a, b } });

describe("schedule seed", () => {
  it("has 12 group matches + 3 knockouts, each pair meeting once", () => {
    expect(MATCHES).toHaveLength(15);
    const pairs = MATCHES.filter((m) => m.stage === "group").map((m) => [m.teamA, m.teamB].sort().join("-"));
    expect(new Set(pairs).size).toBe(12);
  });

  it("schedules 3 group matches per day at 9:00 PM, 9:40 PM, 10:20 PM with no back-to-back team", () => {
    const groupMatches = MATCHES.filter((m) => m.stage === "group");
    const byDay = new Map<string, typeof groupMatches>();
    for (const m of groupMatches) {
      byDay.set(m.day, [...(byDay.get(m.day) ?? []), m]);
    }
    expect(byDay.size).toBe(4);
    for (const list of byDay.values()) {
      expect(list).toHaveLength(3);
      expect(list.map((m) => {
        const ts = startsAtOf(m);
        expect(ts).not.toBeNull();
        return timeEn(ts!);
      })).toEqual(["9:00 PM", "9:40 PM", "10:20 PM"]);
      for (let i = 1; i < list.length; i++) {
        const prev = new Set([list[i - 1].teamA, list[i - 1].teamB]);
        expect(prev.has(list[i].teamA)).toBe(false);
        expect(prev.has(list[i].teamB)).toBe(false);
      }
    }
  });
});

describe("tournament flow", () => {
  it("starts with nothing live and M01 next; knockouts unresolved", () => {
    const t = buildTournament({});
    expect(t.live).toBeNull();
    expect(t.next?.def.id).toBe("M01");
    expect(t.byId["M13"].teamA).toBeNull();
    expect(t.byId["M13"].canScore).toBe(false);
  });

  it("a finished group match shows as done with a winner", () => {
    const t = buildTournament({ M01: done(15, 9) });
    expect(t.byId["M01"]).toMatchObject({ status: "done", winner: "a" });
    expect(t.next?.def.id).toBe("M02");
  });

  it("tracks a live match from rallies", () => {
    const t = buildTournament({ M01: { ...emptyState(), started: true, events: "aab" } });
    expect(t.live?.def.id).toBe("M01");
    expect(t.byId["M01"].score).toEqual({ a: 2, b: 1 });
    expect(t.byId["M01"].server).toBe("b"); // 3 rallies played: a,a then b serves
  });

  it("resolves semifinals, final and champion once groups are complete", () => {
    // Group A: a1 3-0, a2 2-1, a3 1-2, a4 0-3.  Group B: b1 3-0, b2 2-1, b3 1-2, b4 0-3.
    const s: Record<string, MatchState> = {
      M01: done(15, 5), // a1 > a2
      M02: done(15, 5), // b1 > b2
      M03: done(15, 5), // b3 > b4
      M04: done(15, 5), // a3 > a4
      M05: done(15, 5), // b1 > b3
      M06: done(15, 5), // a1 > a3
      M07: done(15, 5), // a2 > a4
      M08: done(15, 5), // b2 > b4
      M09: done(15, 5), // a1 > a4
      M10: done(15, 5), // a2 > a3
      M11: done(15, 5), // b1 > b4
      M12: done(15, 5), // b2 > b3
    };
    let t = buildTournament(s);
    expect(t.groupDone).toEqual({ A: true, B: true });
    expect(t.byId["M13"].teamA?.id).toBe("a1"); // A1
    expect(t.byId["M13"].teamB?.id).toBe("b2"); // B2
    expect(t.byId["M14"].teamA?.id).toBe("b1"); // B1
    expect(t.byId["M14"].teamB?.id).toBe("a2"); // A2
    expect(t.byId["M15"].canScore).toBe(false);

    s.M13 = done(15, 11); // a1 wins
    s.M14 = done(8, 15); // a2 wins
    t = buildTournament(s);
    expect(t.byId["M15"].teamA?.id).toBe("a1");
    expect(t.byId["M15"].teamB?.id).toBe("a2");

    s.M15 = done(15, 12);
    t = buildTournament(s);
    expect(t.champion?.id).toBe("a1");
    expect(t.runnerUp?.id).toBe("a2");
  });

  it("does not seed semifinals while the group boundary is tied", () => {
    // Group A all done but a1/a2/a3 end level on wins and everything else.
    const s: Record<string, MatchState> = {
      M01: done(15, 10), // a1 > a2
      M04: done(15, 10), // a3 > a4
      M06: done(10, 15), // a3 > a1
      M07: done(15, 10), // a2 > a4
      M09: done(15, 10), // a1 > a4
      M10: done(15, 10), // a2 > a3
    };
    const t = buildTournament(s);
    expect(t.groupDone.A).toBe(true);
    expect(t.byId["M13"].teamA).toBeNull(); // organizer must resolve (override) after a play-off
  });

  it("keeps knockouts M13-M15 off Dec 27 with no scheduled timestamp", () => {
    const sunMatches = MATCHES.filter((m) => m.day === "2026-12-27");
    expect(sunMatches.map((m) => m.id)).toEqual(["M10", "M11", "M12"]);

    const knockouts = MATCHES.filter((m) => m.stage !== "group");
    expect(knockouts.map((m) => m.id)).toEqual(["M13", "M14", "M15"]);
    for (const m of knockouts) {
      expect(m.day).toBe(TBD_DAY);
      expect(startsAtOf(m)).toBeNull();
    }
  });

  it("organizer override fills a knockout slot", () => {
    const t = buildTournament({ M13: { ...emptyState(), teamA: "a3", teamB: "b4" } });
    expect(t.byId["M13"].teamA?.id).toBe("a3");
    expect(t.byId["M13"].canScore).toBe(true);
  });

  it("skips postponed matches when picking next and falls back only if all remaining are postponed", () => {
    const t = buildTournament({
      M01: done(15, 9),
      M02: { ...emptyState(), postponed: true },
      M03: done(15, 11),
    });
    // Fri · 25 Dec opener is M04, not postponed M02
    expect(t.next?.def.id).toBe("M04");
    expect(t.next?.effectiveDay).toBe("2026-12-25");

    // If every remaining scheduled match is postponed, fall back gracefully
    const allPostponed: Record<string, MatchState> = {};
    for (let i = 1; i <= 15; i++) {
      const id = `M${String(i).padStart(2, "0")}`;
      allPostponed[id] = i <= 12 ? done(15, 10) : { ...emptyState(), postponed: true };
    }
    const tFallback = buildTournament(allPostponed);
    expect(tFallback.next?.def.id).toBe("M13");
  });

  it("orders next match by effective dateOverride/timeOverride (TBD last)", () => {
    // M01 & M03 done; M02 rescheduled to Thu Dec 24 at 21:30 (not postponed) -> comes before Fri Dec 25 M04
    const tEarlier = buildTournament({
      M01: done(15, 9),
      M03: done(15, 11),
      M02: {
        ...emptyState(),
        dateOverride: "2026-12-24",
        timeOverride: "21:30",
        postponed: false,
      },
    });
    expect(tEarlier.next?.def.id).toBe("M02");
    expect(tEarlier.next?.effectiveDay).toBe("2026-12-24");
    expect(timeEn(tEarlier.next!.startsAt!)).toBe("9:30 PM");

    // M02 rescheduled to Sat Dec 26 -> Fri Dec 25 M04 comes first
    const tLater = buildTournament({
      M01: done(15, 9),
      M03: done(15, 11),
      M02: {
        ...emptyState(),
        dateOverride: "2026-12-26",
        timeOverride: "22:00",
        postponed: false,
      },
    });
    expect(tLater.next?.def.id).toBe("M04");

    // Rescheduled knockout M13 with a future date beats undated TBD M14/M15
    const groupsDone: Record<string, MatchState> = {};
    for (let i = 1; i <= 12; i++) {
      groupsDone[`M${String(i).padStart(2, "0")}`] = done(15, 10);
    }
    groupsDone.M14 = { ...emptyState(), dateOverride: "2026-12-28", timeOverride: "21:00" };
    const tKo = buildTournament(groupsDone);
    expect(tKo.next?.def.id).toBe("M14");
  });
});
