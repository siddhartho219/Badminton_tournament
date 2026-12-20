import { describe, expect, it } from "vitest";
import { MATCHES } from "./seed";
import { buildTournament } from "./tournament";
import { emptyState, type MatchState } from "./types";

const done = (a: number, b: number): MatchState => ({ ...emptyState(), started: true, manual: { a, b } });

describe("schedule seed", () => {
  it("has 12 group matches + 3 knockouts, each pair meeting once", () => {
    expect(MATCHES).toHaveLength(15);
    const pairs = MATCHES.filter((m) => m.stage === "group").map((m) => [m.teamA, m.teamB].sort().join("-"));
    expect(new Set(pairs).size).toBe(12);
  });

  it("no team plays twice on the same day", () => {
    const seen = new Set<string>();
    for (const m of MATCHES.filter((x) => x.stage === "group")) {
      for (const t of [m.teamA, m.teamB]) {
        const key = `${m.day}:${t}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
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
      M03: done(15, 5), // a3 > a4
      M04: done(15, 5), // b3 > b4
      M05: done(15, 5), // a1 > a3
      M06: done(15, 5), // b1 > b3
      M07: done(15, 5), // a2 > a4
      M08: done(15, 5), // b2 > b4
      M09: done(15, 5), // a1 > a4
      M10: done(15, 5), // b1 > b4
      M11: done(15, 5), // a2 > a3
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
      M03: done(15, 10), // a3 > a4
      M05: done(10, 15), // a3 > a1
      M07: done(15, 10), // a2 > a4
      M09: done(15, 10), // a1 > a4
      M11: done(15, 10), // a2 > a3
    };
    const t = buildTournament(s);
    expect(t.groupDone.A).toBe(true);
    expect(t.byId["M13"].teamA).toBeNull(); // organizer must resolve (override) after a play-off
  });

  it("organizer override fills a knockout slot", () => {
    const t = buildTournament({ M13: { ...emptyState(), teamA: "a3", teamB: "b4" } });
    expect(t.byId["M13"].teamA?.id).toBe("a3");
    expect(t.byId["M13"].canScore).toBe(true);
  });
});
