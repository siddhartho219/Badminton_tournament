import { describe, expect, it } from "vitest";
import { activeDayOnScroll, pickScrollTargetMatchId, teamForm, todayDhaka } from "./schedule-helpers";
import { buildTournament } from "./tournament";
import { emptyState, type MatchState } from "./types";

function makeWin(winner: "a" | "b"): MatchState {
  return { ...emptyState(), started: true, events: winner.repeat(15) };
}

describe("todayDhaka", () => {
  it("converts UTC timestamps across midnight into Dhaka date (UTC+6)", () => {
    expect(todayDhaka(Date.parse("2026-12-22T17:59:59Z"))).toBe("2026-12-22");
    expect(todayDhaka(Date.parse("2026-12-22T18:00:00Z"))).toBe("2026-12-23");
    expect(todayDhaka(Date.parse("2026-12-27T12:00:00Z"))).toBe("2026-12-27");
  });
});

describe("teamForm", () => {
  it("returns empty array when no matches are finished", () => {
    const t = buildTournament({});
    expect(teamForm("a1", t.views)).toEqual([]);
  });

  it("ignores live and scheduled matches and sorts results chronologically", () => {
    // Group A matches for a1: M01 (a1 vs a2), M05 (a1 vs a3), M09 (a1 vs a4)
    const t = buildTournament({
      M09: makeWin("a"), // won
      M05: makeWin("b"), // lost
      M01: { ...emptyState(), started: true, events: "aaa" }, // live (must be ignored)
    });
    expect(teamForm("a1", t.views)).toEqual(["L", "W"]);
    // For a3 in M05, a3 is teamB and won
    expect(teamForm("a3", t.views)).toEqual(["W"]);
    // For a4 in M09, a4 is teamB and lost
    expect(teamForm("a4", t.views)).toEqual(["L"]);
  });

  it("tracks full 3-match form for a team as both teamA and teamB", () => {
    const t = buildTournament({
      M01: makeWin("a"), // a1 beats a2
      M07: makeWin("a"), // a2 beats a4
      M11: makeWin("b"), // a3 beats a2
    });
    expect(teamForm("a2", t.views)).toEqual(["L", "W", "L"]);
  });
});

describe("pickScrollTargetMatchId", () => {
  it("prefers a live match over an earlier scheduled match", () => {
    const t = buildTournament({
      M04: { ...emptyState(), started: true, events: "ab" },
    });
    expect(pickScrollTargetMatchId(t.views)).toBe("M04");
  });

  it("returns the first scheduled match when nothing is live", () => {
    const t = buildTournament({
      M01: makeWin("a"),
      M02: makeWin("b"),
    });
    expect(pickScrollTargetMatchId(t.views)).toBe("M03");
  });

  it("returns null when all matches are finished", () => {
    const states: Record<string, MatchState> = {};
    for (let i = 1; i <= 15; i++) {
      states[`M${String(i).padStart(2, "0")}`] = makeWin("a");
    }
    const t = buildTournament(states);
    expect(pickScrollTargetMatchId(t.views)).toBeNull();
  });
});

describe("activeDayOnScroll", () => {
  const days = [
    { date: "2026-12-23", top: 200 },
    { date: "2026-12-25", top: 700 },
    { date: "2026-12-26", top: 1200 },
    { date: "2026-12-27", top: 1700 },
  ];

  it("returns null for empty input", () => {
    expect(activeDayOnScroll([], 0)).toBeNull();
  });

  it("returns the first day before crossing the second threshold", () => {
    expect(activeDayOnScroll(days, 0, 180)).toBe("2026-12-23");
    expect(activeDayOnScroll(days, 519, 180)).toBe("2026-12-23");
  });

  it("switches days as scroll passes each section top", () => {
    expect(activeDayOnScroll(days, 520, 180)).toBe("2026-12-25");
    expect(activeDayOnScroll(days, 1050, 180)).toBe("2026-12-26");
    expect(activeDayOnScroll(days, 2000, 180)).toBe("2026-12-27");
  });
});
