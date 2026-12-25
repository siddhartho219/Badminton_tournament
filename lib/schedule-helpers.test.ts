import { describe, expect, it } from "vitest";
import { timeEn } from "./i18n";
import {
  activeDayOnScroll,
  formatTimeHHmmDhaka,
  groupMatchesByDay,
  nextMatchOnDay,
  pickScrollTargetMatchId,
  teamForm,
  todayDhaka,
} from "./schedule-helpers";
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
    // Group A matches for a1: M01 (a1 vs a2), M06 (a1 vs a3), M09 (a1 vs a4)
    const t = buildTournament({
      M09: makeWin("a"), // won
      M06: makeWin("b"), // lost
      M01: { ...emptyState(), started: true, events: "aaa" }, // live (must be ignored)
    });
    expect(teamForm("a1", t.views)).toEqual(["L", "W"]);
    // For a3 in M06, a3 is teamB and won
    expect(teamForm("a3", t.views)).toEqual(["W"]);
    // For a4 in M09, a4 is teamB and lost
    expect(teamForm("a4", t.views)).toEqual(["L"]);
  });

  it("tracks full 3-match form for a team as both teamA and teamB", () => {
    const t = buildTournament({
      M01: makeWin("a"), // a1 beats a2
      M07: makeWin("a"), // a2 beats a4
      M10: makeWin("b"), // a3 beats a2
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

describe("groupMatchesByDay and reschedule overrides", () => {
  it("groups matches dynamically, adds new dates chronologically, and keeps undated knockouts in tbd", () => {
    const t = buildTournament({
      // Postpone M02 from Dec 23 to Dec 24 (new date between Dec 23 and Dec 25)
      M02: { ...emptyState(), dateOverride: "2026-12-24", timeOverride: "21:30", postponed: true },
      // Schedule knockout M13 on Dec 28 (new date after Dec 27)
      M13: { ...emptyState(), dateOverride: "2026-12-28", timeOverride: "20:45" },
    });

    const grouped = groupMatchesByDay(t.views);
    expect(grouped.days.map((d) => d.date)).toEqual([
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
      "2026-12-28",
    ]);

    const dec23 = grouped.days.find((d) => d.date === "2026-12-23")!;
    expect(dec23.matches.map((m) => m.def.id)).toEqual(["M01", "M03"]);
    expect(dec23.isCustomDay).toBe(false);

    const dec24 = grouped.days.find((d) => d.date === "2026-12-24")!;
    expect(dec24.isCustomDay).toBe(true);
    expect(dec24.matches.map((m) => m.def.id)).toEqual(["M02"]);
    expect(dec24.matches[0].isPostponed).toBe(true);
    expect(timeEn(dec24.matches[0].startsAt!)).toBe("9:30 PM");

    const dec28 = grouped.days.find((d) => d.date === "2026-12-28")!;
    expect(dec28.isCustomDay).toBe(true);
    expect(dec28.matches.map((m) => m.def.id)).toEqual(["M13"]);
    expect(timeEn(dec28.matches[0].startsAt!)).toBe("8:45 PM");

    expect(grouped.tbd.map((m) => m.def.id)).toEqual(["M14", "M15"]);
  });

  it("finds the next scheduled match on the same effective day and formats HH:mm Dhaka time", () => {
    const t = buildTournament({
      M02: makeWin("a"), // already done, should be skipped when looking after M01
    });
    const next = nextMatchOnDay(t.byId["M01"], t.views);
    expect(next?.def.id).toBe("M03");
    expect(formatTimeHHmmDhaka(t.byId["M01"].startsAt!)).toBe("21:00");
    expect(nextMatchOnDay(t.byId["M03"], t.views)).toBeNull();
  });

  it("sorts matches within a day by effective timeOverride and keeps originalStartsAt/startedAt accurate", () => {
    const actualStartMs = Date.parse("2026-12-23T21:12:00+06:00");
    const t = buildTournament({
      M01: { ...emptyState(), started: true, startedAt: actualStartMs, timeOverride: "22:00" },
      M02: { ...emptyState(), started: true, events: "a".repeat(15) }, // finished with no startedAt
      M03: { ...emptyState(), timeOverride: "20:45" },
    });

    const dec23 = groupMatchesByDay(t.views).days.find((d) => d.date === "2026-12-23")!;
    // Effective times: M03 (20:45) -> M02 (21:40 seed) -> M01 (22:00)
    expect(dec23.matches.map((m) => m.def.id)).toEqual(["M03", "M02", "M01"]);

    expect(timeEn(t.byId["M01"].originalStartsAt!)).toBe("9:00 PM");
    expect(timeEn(t.byId["M01"].startsAt!)).toBe("10:00 PM");
    expect(t.byId["M01"].hasTimeOrDateOverride).toBe(true);
    expect(t.byId["M01"].startedAt).toBe(actualStartMs);
    expect(timeEn(t.byId["M01"].startedAt!)).toBe("9:12 PM");

    // Finished match without startedAt stays null (never invents a fake timestamp)
    expect(t.byId["M02"].startedAt).toBeNull();
    expect(t.byId["M02"].hasTimeOrDateOverride).toBe(false);

    // Override matching original seed date/time does not trigger redundant "Originally:" label
    const tSame = buildTournament({
      M02: { ...emptyState(), dateOverride: "2026-12-23", timeOverride: "21:40", postponed: true },
    });
    expect(tSame.byId["M02"].hasTimeOrDateOverride).toBe(false);
    expect(tSame.byId["M02"].hasScheduleOverride).toBe(true);
  });
});
