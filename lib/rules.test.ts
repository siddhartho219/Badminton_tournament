import { describe, expect, it } from "vitest";
import {
  applyRally,
  calloutOf,
  initialGame,
  isValidFinalScore,
  MAX_PENALTY_DROPS,
  replay,
  serverOf,
} from "./rules";

describe("scoring", () => {
  it("adds one point to the rally winner", () => {
    const g = applyRally(initialGame(), "a");
    expect(g).toMatchObject({ a: 1, b: 0, winner: null });
  });

  it("first to 15 wins", () => {
    const g = replay("a".repeat(15));
    expect(g).toMatchObject({ a: 15, b: 0, winner: "a" });
  });

  it("penalises a side on 14 when the other side wins a rally", () => {
    const g = replay("a".repeat(14) + "b");
    expect(g).toMatchObject({ a: 13, b: 1, winner: null });
  });

  it("a side on 13 is not penalised when the other side reaches 14 and 15", () => {
    const g = replay("ab".repeat(13) + "bb"); // 13-13, then b scores twice
    expect(g).toMatchObject({ a: 13, b: 15, winner: "b" });
  });

  it("a side reaching 14 pulls the other side from 14 to 13", () => {
    const g = replay("a".repeat(14) + "b".repeat(13)); // a:14 -> penalties as b scores
    expect(g).toMatchObject({ a: 13, b: 13, winner: null });
  });

  it("the side on 14 can win by scoring again", () => {
    const g = replay("a".repeat(14) + "b" + "aa");
    expect(g).toMatchObject({ a: 15, winner: "a" });
  });

  it("ignores rallies after the game is over", () => {
    const g = replay("a".repeat(15) + "bbbb");
    expect(g).toMatchObject({ a: 15, b: 0, winner: "a" });
  });

  it("drops 14 to 13 only for the first two losses at 14, then caps at 2 drops", () => {
    // 1st time at 14, A loses -> 13-1, drops.a = 1
    const first = "a".repeat(14) + "b";
    expect(replay(first)).toMatchObject({ a: 13, b: 1, winner: null, drops: { a: 1, b: 0 } });

    // 2nd time at 14, A loses -> 13-2, drops.a = 2
    const second = first + "ab";
    expect(replay(second)).toMatchObject({ a: 13, b: 2, winner: null, drops: { a: 2, b: 0 } });

    // 3rd time at 14, A loses -> stays 14-3, drops.a stays 2
    const third = second + "ab";
    expect(replay(third)).toMatchObject({ a: 14, b: 3, winner: null, drops: { a: 2, b: 0 } });

    // 4th loss still does not drop A
    const fourth = third + "b";
    expect(replay(fourth)).toMatchObject({ a: 14, b: 4, winner: null, drops: { a: 2, b: 0 } });
  });

  it("restores drops to 1 on undo after the 2nd drop and re-enables the drop", () => {
    const afterTwoDrops = "a".repeat(14) + "b" + "ab"; // 13-2, drops.a = 2
    expect(replay(afterTwoDrops)).toMatchObject({ a: 13, b: 2, drops: { a: 2, b: 0 } });

    // Undo the 2nd drop rally -> back to 14-1, drops.a = 1
    const undone = afterTwoDrops.slice(0, -1);
    expect(replay(undone)).toMatchObject({ a: 14, b: 1, drops: { a: 1, b: 0 } });

    // Replaying a loss at 14 triggers the 2nd drop again -> 13-2, drops.a = 2
    expect(replay(undone + "b")).toMatchObject({ a: 13, b: 2, drops: { a: 2, b: 0 } });
  });

  it("tracks drop counters independently for both teams", () => {
    const bothIndependent =
      "a".repeat(13) +
      "b".repeat(13) + // 13-13
      "ab" + // A reaches 14 then drops to 13 (drops.a=1), B reaches 14
      "a" + // B drops to 13 (drops.b=1), A reaches 14
      "b"; // A drops to 13 (drops.a=2), B reaches 14
    expect(replay(bothIndependent)).toMatchObject({
      a: 13,
      b: 14,
      winner: null,
      drops: { a: 2, b: 1 },
    });

    // A wins next -> A reaches 14, and B STILL drops to 13 independently (drops.b=2)
    const bSecondDrop = bothIndependent + "a";
    expect(replay(bSecondDrop)).toMatchObject({
      a: 14,
      b: 13,
      winner: null,
      drops: { a: 2, b: 2 },
    });

    // B wins next -> A stays on 14 (2 drops already used), so score reaches 14-14
    expect(replay(bSecondDrop + "b")).toMatchObject({
      a: 14,
      b: 14,
      winner: null,
      drops: { a: 2, b: 2 },
    });
  });

  it("caps drops at 2 per team and allows 14-14 / 15-14 endings (random games)", () => {
    let seed = 42;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    let saw14All = false;
    let saw15to14 = false;
    for (let game = 0; game < 1000; game++) {
      let g = initialGame();
      let steps = 0;
      while (!g.winner && steps++ < 5000) {
        g = applyRally(g, rnd() < 0.5 ? "a" : "b");
        expect(g.drops.a).toBeLessThanOrEqual(MAX_PENALTY_DROPS);
        expect(g.drops.b).toBeLessThanOrEqual(MAX_PENALTY_DROPS);
        if (g.a === 14 && g.b === 14) saw14All = true;
        expect(g.a).toBeGreaterThanOrEqual(0);
        expect(g.b).toBeGreaterThanOrEqual(0);
      }
      expect(g.winner).not.toBeNull();
      expect(Math.min(g.a, g.b)).toBeLessThanOrEqual(14);
      expect(Math.max(g.a, g.b)).toBe(15);
      if (Math.min(g.a, g.b) === 14) saw15to14 = true;
    }
    expect(saw14All).toBe(true);
    expect(saw15to14).toBe(true);
  });
});

describe("serve rotation", () => {
  it("passes the serve after every 2 rallies", () => {
    expect([0, 1, 2, 3, 4, 5].map((r) => serverOf("a", r))).toEqual(["a", "a", "b", "b", "a", "a"]);
    expect([0, 1, 2, 3].map((r) => serverOf("b", r))).toEqual(["b", "b", "a", "a"]);
  });
});

describe("callouts", () => {
  it("shows hope ball at 13 and game ball at 14", () => {
    expect(calloutOf({ a: 13, b: 5, winner: null })).toEqual({ kind: "hope", sides: ["a"] });
    expect(calloutOf({ a: 14, b: 5, winner: null })).toEqual({ kind: "gameBall", sides: ["a"] });
    expect(calloutOf({ a: 14, b: 13, winner: null })).toEqual({ kind: "gameBall", sides: ["a"] });
    expect(calloutOf({ a: 3, b: 5, winner: null })).toBeNull();
    expect(calloutOf({ a: 15, b: 5, winner: "a" })).toBeNull();
  });
});

describe("manual final score validation", () => {
  it("accepts 15 vs 0..13 either way round", () => {
    expect(isValidFinalScore(15, 0)).toBe(true);
    expect(isValidFinalScore(9, 15)).toBe(true);
    expect(isValidFinalScore(15, 13)).toBe(true);
  });
  it("rejects impossible scores", () => {
    expect(isValidFinalScore(15, 14)).toBe(false);
    expect(isValidFinalScore(15, 15)).toBe(false);
    expect(isValidFinalScore(14, 12)).toBe(false);
    expect(isValidFinalScore(16, 3)).toBe(false);
    expect(isValidFinalScore(15, -1)).toBe(false);
    expect(isValidFinalScore(15, 2.5)).toBe(false);
  });
});
