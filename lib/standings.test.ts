import { describe, expect, it } from "vitest";
import { computeStandings, type Result } from "./standings";

const ids = ["w", "x", "y", "z"];
const r = (a: string, b: string, scoreA: number, scoreB: number): Result => ({ a, b, scoreA, scoreB });

describe("standings", () => {
  it("ranks by wins and records played/pf/pa/pd", () => {
    const rows = computeStandings(ids, [r("w", "x", 15, 5), r("w", "y", 15, 7), r("x", "y", 15, 9)]);
    // y and z are both 0-wins; z (never played, pd 0) is above y (pd -14)
    expect(rows.map((x) => x.teamId)).toEqual(["w", "x", "z", "y"]);
    expect(rows[0]).toMatchObject({ played: 2, won: 2, lost: 0, pf: 30, pa: 12, pd: 18 });
    expect(rows[2]).toMatchObject({ teamId: "z", played: 0, won: 0 });
  });

  it("2-way tie: head-to-head beats point difference", () => {
    // x and y both 1-1. y has a much better point difference, but x beat y.
    const rows = computeStandings(ids, [
      r("x", "y", 15, 13), // x beats y narrowly
      r("y", "z", 15, 0), // y big win
      r("w", "x", 15, 2), // x loses to w
      r("w", "z", 15, 0),
      r("w", "y", 15, 0), // y loses to w
    ]);
    const order = rows.map((x) => x.teamId);
    expect(order.indexOf("x")).toBeLessThan(order.indexOf("y"));
  });

  it("3-way tie: point difference decides", () => {
    // x beats y, y beats z, z beats x (all 1-1) and each beats w.
    const rows = computeStandings(ids, [
      r("x", "y", 15, 10),
      r("y", "z", 15, 5),
      r("z", "x", 15, 8),
      r("x", "w", 15, 0),
      r("y", "w", 15, 0),
      r("z", "w", 15, 0),
    ]);
    // pd: x = (5)+(-7)+15 = 13, y = (-5)+(10)+15 = 20, z = (-10)+(7)+15 = 12
    expect(rows.map((x) => x.teamId)).toEqual(["y", "x", "z", "w"]);
    expect(rows.every((x) => !x.tiedWithNext)).toBe(true);
  });

  it("flags a play-off when everything is level", () => {
    // x and y: same wins, same pd, same pf, no head-to-head played.
    const rows = computeStandings(["x", "y", "q"], [r("x", "q", 15, 10), r("y", "q", 15, 10)]);
    expect(rows.map((t) => t.teamId).slice(0, 2).sort()).toEqual(["x", "y"]);
    expect(rows[0].tiedWithNext).toBe(true);
    expect(rows[1].tiedWithNext).toBe(false);
  });
});
