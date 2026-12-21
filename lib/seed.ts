import { TBD_DAY } from "./config";
import type { MatchDef, Team } from "./types";

export const TEAMS: Team[] = [
  { id: "a1", group: "A", bn: "বিমল–অনিক", en: "Bimal–Anik" },
  { id: "a2", group: "A", bn: "অনুজ–জয়", en: "Anuj–Joy" },
  { id: "a3", group: "A", bn: "বিশাল–সীমান্ত", en: "Bishal–Simanta" },
  { id: "a4", group: "A", bn: "সৈকত–শিপু", en: "Saikat–Shipu" },
  { id: "b1", group: "B", bn: "তীর্থ–শাওন", en: "Tirtha–Shaon" },
  { id: "b2", group: "B", bn: "সুজিত–সঞ্জয়", en: "Sujit–Sanjay" },
  { id: "b3", group: "B", bn: "হৃদয়–বিজয়", en: "Hridoy–Bijoy" },
  { id: "b4", group: "B", bn: "অনুপ–বিপ্র", en: "Anup–Bipro" },
];

export const TEAM_BY_ID: Record<string, Team> = Object.fromEntries(TEAMS.map((t) => [t.id, t]));

const WED = "2026-12-23";
const FRI = "2026-12-25";
const SAT = "2026-12-26";
const SUN = "2026-12-27";

type G = (no: number, day: string, slot: number, group: "A" | "B", a: string, b: string) => MatchDef;
const g: G = (no, day, slot, group, a, b) => ({
  id: `M${String(no).padStart(2, "0")}`,
  no,
  stage: "group",
  group,
  day,
  slot,
  teamA: a,
  teamB: b,
});

/**
 * 3-matches-per-day poster schedule starting at 9:00 PM Dhaka time.
 * Estimated slots: 9:00 PM (slot 1), 9:40 PM (slot 2), 10:20 PM (slot 3).
 * Dates/times are configured in lib/config.ts.
 */
export const MATCHES: MatchDef[] = [
  // Wednesday (2026-12-23)
  g(1, WED, 1, "A", "a1", "a2"), // বিমল–অনিক vs অনুজ–জয়
  g(2, WED, 2, "B", "b1", "b2"), // তীর্থ–শাওন vs সুজিত–সঞ্জয়
  g(3, WED, 3, "B", "b3", "b4"), // হৃদয়–বিজয় vs অনুপ–বিপ্র
  // Friday (2026-12-25)
  g(4, FRI, 1, "A", "a3", "a4"), // বিশাল–সীমান্ত vs সৈকত–শিপু
  g(5, FRI, 2, "B", "b1", "b3"), // তীর্থ–শাওন vs হৃদয়–বিজয়
  g(6, FRI, 3, "A", "a1", "a3"), // বিমল–অনিক vs বিশাল–সীমান্ত
  // Saturday (2026-12-26)
  g(7, SAT, 1, "A", "a2", "a4"), // অনুজ–জয় vs সৈকত–শিপু
  g(8, SAT, 2, "B", "b2", "b4"), // সুজিত–সঞ্জয় vs অনুপ–বিপ্র
  g(9, SAT, 3, "A", "a1", "a4"), // বিমল–অনিক vs সৈকত–শিপু
  // Sunday (2026-12-27)
  g(10, SUN, 1, "A", "a2", "a3"), // অনুজ–জয় vs বিশাল–সীমান্ত
  g(11, SUN, 2, "B", "b1", "b4"), // তীর্থ–শাওন vs অনুপ–বিপ্র
  g(12, SUN, 3, "B", "b2", "b3"), // সুজিত–সঞ্জয় vs হৃদয়–বিজয়
  // Knockouts (Semifinals + Final) — date & time not yet announced
  {
    id: "M13",
    no: 13,
    stage: "sf",
    day: TBD_DAY,
    slot: 1,
    from: { a: { kind: "rank", group: "A", rank: 1 }, b: { kind: "rank", group: "B", rank: 2 } },
  },
  {
    id: "M14",
    no: 14,
    stage: "sf",
    day: TBD_DAY,
    slot: 2,
    from: { a: { kind: "rank", group: "B", rank: 1 }, b: { kind: "rank", group: "A", rank: 2 } },
  },
  {
    id: "M15",
    no: 15,
    stage: "final",
    day: TBD_DAY,
    slot: 3,
    from: { a: { kind: "winner", match: "M13" }, b: { kind: "winner", match: "M14" } },
  },
];
