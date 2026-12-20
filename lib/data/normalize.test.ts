import { describe, expect, it } from "vitest";
import { resolveBackendMode } from "./index";
import { normalize, toSupabaseRow } from "./normalize";

describe("normalize", () => {
  it("returns empty default state for null, undefined, or non-object input", () => {
    const expected = { started: false, events: "", firstServer: "a", manual: null, teamA: null, teamB: null };
    expect(normalize(null)).toEqual(expected);
    expect(normalize(undefined)).toEqual(expected);
    expect(normalize("invalid")).toEqual(expected);
  });

  it("normalizes camelCase documents (localStorage / Firestore)", () => {
    expect(
      normalize({
        started: true,
        events: "aabx12b",
        firstServer: "b",
        manual: { a: 15, b: 12 },
        teamA: "a1",
        teamB: "b2",
      }),
    ).toEqual({
      started: true,
      events: "aabb",
      firstServer: "b",
      manual: { a: 15, b: 12 },
      teamA: "a1",
      teamB: "b2",
    });
  });

  it("normalizes snake_case rows (Supabase Postgres)", () => {
    expect(
      normalize({
        started: true,
        events: "ababz",
        first_server: "b",
        manual_a: 15,
        manual_b: 9,
        team_a: "b1",
        team_b: "a2",
      }),
    ).toEqual({
      started: true,
      events: "abab",
      firstServer: "b",
      manual: { a: 15, b: 9 },
      teamA: "b1",
      teamB: "a2",
    });
  });

  it("rejects partial, NaN, or non-numeric manual scores", () => {
    expect(normalize({ manual: { a: 15 } }).manual).toBeNull();
    expect(normalize({ manual: { a: 15, b: "12" } }).manual).toBeNull();
    expect(normalize({ manual: { a: Number.NaN, b: 10 } }).manual).toBeNull();
    expect(normalize({ manual_a: 15, manual_b: null }).manual).toBeNull();
  });

  it("defaults invalid firstServer values to 'a' and empty team ids to null", () => {
    const out = normalize({ firstServer: "z", teamA: "", team_b: "" });
    expect(out.firstServer).toBe("a");
    expect(out.teamA).toBeNull();
    expect(out.teamB).toBeNull();
  });
});

describe("toSupabaseRow", () => {
  it("maps MatchState to snake_case Postgres row with sanitized events", () => {
    const row = toSupabaseRow(
      "2026",
      "M01",
      {
        started: true,
        events: "abxab",
        firstServer: "b",
        manual: { a: 15, b: 11 },
        teamA: "a1",
        teamB: null,
      },
      "2026-12-23T11:00:00.000Z",
    );

    expect(row).toEqual({
      season: 2026,
      id: "M01",
      started: true,
      events: "abab",
      first_server: "b",
      manual_a: 15,
      manual_b: 11,
      team_a: "a1",
      team_b: null,
      updated_at: "2026-12-23T11:00:00.000Z",
    });
  });
});

describe("resolveBackendMode", () => {
  it("defaults to local when unset or unrecognized", () => {
    expect(resolveBackendMode(undefined, { firebase: true, supabase: true })).toBe("local");
    expect(resolveBackendMode("", { firebase: true, supabase: true })).toBe("local");
    expect(resolveBackendMode("unknown", { firebase: true, supabase: true })).toBe("local");
  });

  it("selects firebase or supabase only when credentials are configured", () => {
    expect(resolveBackendMode("firebase", { firebase: true, supabase: false })).toBe("firebase");
    expect(resolveBackendMode("firebase", { firebase: false, supabase: true })).toBe("local");
    expect(resolveBackendMode("supabase", { firebase: false, supabase: true })).toBe("supabase");
    expect(resolveBackendMode("supabase", { firebase: true, supabase: false })).toBe("local");
  });
});
