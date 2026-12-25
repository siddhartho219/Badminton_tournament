import { describe, expect, it } from "vitest";
import { computeStandings, type Result } from "./standings";

const ids = ["w", "x", "y", "z"];
const r = (a: string, b: string, scoreA: number, scoreB: number): Result => ({ a, b, scoreA, scoreB });

describe("standings", () => {
  it("calculates +1 per win and -1 per loss (0 unplayed) accurately", () => {
    const oneWin = computeStandings(["a", "b"], [r("a", "b", 15, 10)]);
    expect(oneWin.find((t) => t.teamId === "a")?.points).toBe(1); // 1W 0L = +1
    expect(oneWin.find((t) => t.teamId === "b")?.points).toBe(-1); // 0W 1L = -1

    const twoOne = computeStandings(
      ["a", "b", "c", "d"],
      [r("a", "b", 15, 10), r("a", "c", 15, 10), r("d", "a", 15, 10), r("b", "c", 15, 10)],
    );
    expect(twoOne.find((t) => t.teamId === "a")).toMatchObject({ won: 2, lost: 1, points: 1 }); // 2W 1L = +1
    expect(twoOne.find((t) => t.teamId === "b")).toMatchObject({ won: 1, lost: 1, points: 0 }); // 1W 1L = 0
  });

  it("ranks by points (+1/-1) then PD and records played/pf/pa/pd", () => {
    const rows = computeStandings(ids, [r("w", "x", 15, 5), r("w", "y", 15, 7), r("x", "y", 15, 9)]);
    // w: 2-0 (+2), z: 0-0 (0, pd 0), x: 1-1 (0, pd -4), y: 0-2 (-2, pd -14)
    expect(rows.map((t) => t.teamId)).toEqual(["w", "z", "x", "y"]);
    expect(rows[0]).toMatchObject({ played: 2, won: 2, lost: 0, points: 2, pf: 30, pa: 12, pd: 18 });
    expect(rows[1]).toMatchObject({ teamId: "z", played: 0, won: 0, lost: 0, points: 0 });
    expect(rows[2]).toMatchObject({ teamId: "x", played: 2, won: 1, lost: 1, points: 0, pd: -4 });
    expect(rows[3]).toMatchObject({ teamId: "y", played: 2, won: 0, lost: 2, points: -2, pd: -14 });
  });

  it("2-way tie on points: head-to-head beats point difference", () => {
    // x and y both finish 2-1 (+1 pt); w and z both finish 1-2 (-1 pt).
    // y has a much better point difference, but x beat y head-to-head.
    const twoWay = computeStandings(ids, [
      r("x", "y", 15, 13), // x > y (+2 / -2)
      r("y", "z", 15, 0), // y > z (+15)
      r("y", "w", 15, 1), // y > w (+14)
      r("x", "z", 15, 12), // x > z (+3)
      r("w", "x", 15, 5), // w > x (+10 / -10)
      r("z", "w", 15, 10), // z > w (+5 / -5)
    ]);
    expect(twoWay.find((t) => t.teamId === "x")?.points).toBe(1);
    expect(twoWay.find((t) => t.teamId === "y")?.points).toBe(1);
    expect(twoWay.map((t) => t.teamId).slice(0, 2)).toEqual(["x", "y"]);
  });

  it("3-way tie on points: point difference decides", () => {
    // x beats y, y beats z, z beats x and each beats w (all 2-1 = +1 pt).
    const rows = computeStandings(ids, [
      r("x", "y", 15, 10),
      r("y", "z", 15, 5),
      r("z", "x", 15, 8),
      r("x", "w", 15, 0),
      r("y", "w", 15, 0),
      r("z", "w", 15, 0),
    ]);
    // pd: x = 13, y = 20, z = 12
    expect(rows.map((t) => t.teamId)).toEqual(["y", "x", "z", "w"]);
    expect(rows.every((t) => !t.tiedWithNext)).toBe(true);
    expect(rows[0].points).toBe(1);
    expect(rows[3].points).toBe(-3);
  });

  it("flags a play-off when everything is level", () => {
    // x and y: same points (+1), same pd, same pf, no head-to-head played.
    const rows = computeStandings(["x", "y", "q"], [r("x", "q", 15, 10), r("y", "q", 15, 10)]);
    expect(rows.map((t) => t.teamId).slice(0, 2).sort()).toEqual(["x", "y"]);
    expect(rows[0].tiedWithNext).toBe(true);
    expect(rows[1].tiedWithNext).toBe(false);
  });
});
