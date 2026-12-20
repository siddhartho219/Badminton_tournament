import { describe, expect, it } from "vitest";
import { applyRally, calloutOf, initialGame, isValidFinalScore, replay, serverOf } from "./rules";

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

  it("never has both sides on 14 and loser ends 0..13 (random games)", () => {
    let seed = 42;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    for (let game = 0; game < 500; game++) {
      let g = initialGame();
      let steps = 0;
      while (!g.winner && steps++ < 5000) {
        g = applyRally(g, rnd() < 0.5 ? "a" : "b");
        expect(g.a === 14 && g.b === 14).toBe(false);
        expect(g.a).toBeGreaterThanOrEqual(0);
        expect(g.b).toBeGreaterThanOrEqual(0);
      }
      expect(g.winner).not.toBeNull();
      expect(Math.min(g.a, g.b)).toBeLessThanOrEqual(13);
      expect(Math.max(g.a, g.b)).toBe(15);
    }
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
