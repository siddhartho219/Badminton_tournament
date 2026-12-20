import { describe, expect, it } from "vitest";
import { buildSeasonTimeline } from "./seasons";

describe("buildSeasonTimeline", () => {
  it("marks the current season as live when there is no champion and keeps future years empty", () => {
    const list = buildSeasonTimeline(
      { year: "2026", champion: null, runnerUp: null, matchesPlayed: 4, totalMatches: 15 },
      ["2027", "2028"],
    );

    expect(list).toHaveLength(3);
    expect(list[0]).toEqual({
      year: "2026",
      path: "seasons/2026",
      status: "live",
      champion: null,
      runnerUp: null,
      matchesPlayed: 4,
      totalMatches: 15,
    });
    expect(list[1]).toEqual({
      year: "2027",
      path: "seasons/2027",
      status: "coming",
      champion: null,
      runnerUp: null,
      matchesPlayed: 0,
      totalMatches: 0,
    });
    expect(list[2].status).toBe("coming");
    expect(list[2].champion).toBeNull();
  });

  it("marks the current season as done when a champion is decided", () => {
    const list = buildSeasonTimeline(
      { year: "2026", champion: "বিমল–অনিক", runnerUp: "তীর্থ–শাওন", matchesPlayed: 15, totalMatches: 15 },
      ["2027"],
    );

    expect(list[0].status).toBe("done");
    expect(list[0].champion).toBe("বিমল–অনিক");
    expect(list[0].runnerUp).toBe("তীর্থ–শাওন");
    expect(list[1].champion).toBeNull();
  });

  it("filters out the current year if duplicated in upcomingYears", () => {
    const list = buildSeasonTimeline(
      { year: "2026", champion: null, runnerUp: null, matchesPlayed: 0, totalMatches: 15 },
      ["2026", "2027"],
    );
    expect(list.map((s) => s.year)).toEqual(["2026", "2027"]);
  });
});
