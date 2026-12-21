import { describe, expect, it } from "vitest";
import { buildRallyTimeline } from "./rally-timeline";
import { replay } from "./rules";

describe("buildRallyTimeline", () => {
  it("returns an empty array for an empty rally log", () => {
    expect(buildRallyTimeline("", "a")).toEqual([]);
  });

  it("rotates server every 2 rallies regardless of who wins", () => {
    const steps = buildRallyTimeline("ababab", "a");
    expect(steps.map((s) => s.server)).toEqual(["a", "a", "b", "b", "a", "a"]);
    expect(steps.map((s) => `${s.scoreA}-${s.scoreB}`)).toEqual(["1-0", "1-1", "2-1", "2-2", "3-2", "3-3"]);
  });

  it("marks the 14 -> 13 penalty drop on the correct side", () => {
    const events = "a".repeat(14) + "b" + "aa";
    const steps = buildRallyTimeline(events, "b");
    expect(steps[13]).toMatchObject({ index: 14, scoreA: 14, scoreB: 0, penaltyDrop: null, winningPoint: false });
    expect(steps[14]).toMatchObject({ index: 15, winner: "b", scoreA: 13, scoreB: 1, penaltyDrop: "a", winningPoint: false });
    expect(steps[15]).toMatchObject({ index: 16, winner: "a", scoreA: 14, scoreB: 1, penaltyDrop: null, winningPoint: false });
    expect(steps[16]).toMatchObject({ index: 17, winner: "a", scoreA: 15, scoreB: 1, penaltyDrop: null, winningPoint: true });
  });

  it("ignores invalid characters and extra rallies after a win, matching replay()", () => {
    const events = "a".repeat(10) + "x?" + "a".repeat(10);
    const steps = buildRallyTimeline(events, "a");
    const final = replay(events);
    expect(steps).toHaveLength(15);
    expect(steps.at(-1)?.scoreA).toBe(final.a);
    expect(steps.at(-1)?.scoreB).toBe(final.b);
    expect(steps.at(-1)?.winningPoint).toBe(true);
  });
});
