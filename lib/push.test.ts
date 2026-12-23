import { describe, expect, it } from "vitest";
import {
  buildMorningSummaryPayload,
  buildNotificationPayload,
  buildPrematchPayload,
  detectMilestone,
  getDhakaDateKey,
  getMorningMatches,
  getPrematchMatches,
  isSafePushEndpoint,
} from "./push";
import { emptyState } from "./types";

describe("detectMilestone", () => {
  it("fires 'start' on the first rally only", () => {
    const idle = emptyState();
    const startedNoRally = { ...idle, started: true, events: "" };
    const firstRally = { ...idle, started: true, events: "a" };
    const secondRally = { ...idle, started: true, events: "ab" };

    expect(detectMilestone(idle, startedNoRally)).toBeNull();
    expect(detectMilestone(startedNoRally, firstRally)).toBe("start");
    expect(detectMilestone(firstRally, secondRally)).toBeNull();
  });

  it("fires 'hope' when a side climbs to 13, not on subsequent rallies or drop from 14", () => {
    const at12 = { ...emptyState(), started: true, events: "a".repeat(12) };
    const at13 = { ...emptyState(), started: true, events: "a".repeat(13) };
    const at13_1 = { ...emptyState(), started: true, events: "a".repeat(13) + "b" };
    const at14_1 = { ...emptyState(), started: true, events: "a".repeat(13) + "ba" };
    const dropTo13_2 = { ...emptyState(), started: true, events: "a".repeat(13) + "bab" };

    expect(detectMilestone(at12, at13)).toBe("hope");
    expect(detectMilestone(at13, at13_1)).toBeNull();
    expect(detectMilestone(at13_1, at14_1)).toBe("gameBall");
    expect(detectMilestone(at14_1, dropTo13_2)).toBeNull();
  });

  it("fires 'final' on reaching 15 or entering manual final score", () => {
    const at14 = { ...emptyState(), started: true, events: "a".repeat(14) };
    const at15 = { ...emptyState(), started: true, events: "a".repeat(15) };
    expect(detectMilestone(at14, at15)).toBe("final");

    const manual = { ...emptyState(), started: true, manual: { a: 15, b: 9 } };
    expect(detectMilestone(emptyState(), manual)).toBe("final");
    expect(detectMilestone(manual, manual)).toBeNull();
  });

  it("never fires on undo or reset", () => {
    const at13 = { ...emptyState(), started: true, events: "a".repeat(13) };
    const at12 = { ...emptyState(), started: true, events: "a".repeat(12) };
    const at15 = { ...emptyState(), started: true, events: "a".repeat(15) };
    const at14 = { ...emptyState(), started: true, events: "a".repeat(14) };

    expect(detectMilestone(at13, at12)).toBeNull();
    expect(detectMilestone(at15, at14)).toBeNull();
    expect(detectMilestone(at13, emptyState())).toBeNull();
  });
});

describe("buildNotificationPayload", () => {
  it("builds concise bilingual payloads with safe match URLs", () => {
    const start = buildNotificationPayload({
      matchId: "M1",
      matchNo: 1,
      milestone: "start",
      teamABn: "রাকিব-সজীব",
      teamAEn: "Rakib-Sajib",
      teamBBn: "তানভীর-নাঈম",
      teamBEn: "Tanvir-Nayeem",
      scoreA: 1,
      scoreB: 0,
    });
    expect(start.title).toContain("ম্যাচ শুরু");
    expect(start.title).toContain("Match Live");
    expect(start.url).toBe("/match/M1");

    const final = buildNotificationPayload({
      matchId: "M15",
      matchNo: 15,
      milestone: "final",
      teamABn: "দল ক",
      teamAEn: "Team A",
      teamBBn: "দল খ",
      teamBEn: "Team B",
      scoreA: 15,
      scoreB: 11,
      winnerSide: "a",
    });
    expect(final.title).toContain("Match Final");
    expect(final.body).toContain("দল ক");
    expect(final.body).toContain("15-11");
    expect(final.tag).toBe("sbt-M15-final");
  });

  it("falls back to '/' if matchId contains unsafe characters", () => {
    const payload = buildNotificationPayload({
      matchId: "https://evil.example",
      matchNo: 1,
      milestone: "start",
      teamABn: "A",
      teamAEn: "A",
      teamBBn: "B",
      teamBEn: "B",
      scoreA: 1,
      scoreB: 0,
    });
    expect(payload.url).toBe("/");
  });
});

describe("isSafePushEndpoint", () => {
  it("allows standard HTTPS Web Push providers", () => {
    expect(isSafePushEndpoint("https://fcm.googleapis.com/fcm/send/abc123")).toBe(true);
    expect(isSafePushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/abc123")).toBe(true);
    expect(isSafePushEndpoint("https://web.push.apple.com/QAbc123")).toBe(true);
    expect(isSafePushEndpoint("https://wns2-bl2p.notify.windows.com/w/?token=abc")).toBe(true);
  });

  it("rejects non-HTTPS, localhost, and arbitrary domains", () => {
    expect(isSafePushEndpoint("http://fcm.googleapis.com/fcm/send/abc123")).toBe(false);
    expect(isSafePushEndpoint("https://localhost:3000/internal")).toBe(false);
    expect(isSafePushEndpoint("https://evil.example.com/hook")).toBe(false);
    expect(isSafePushEndpoint("https://notfcm.googleapis.com.evil.com/x")).toBe(false);
  });
});

describe("scheduled reminder helpers", () => {
  it("computes Asia/Dhaka date keys across UTC midnight boundary", () => {
    // 2026-12-22T18:30:00Z is 2026-12-23 00:30:00 +06:00 in Dhaka
    expect(getDhakaDateKey(Date.parse("2026-12-22T18:30:00Z"))).toBe("2026-12-23");
    // 2026-12-23T04:00:00Z is 2026-12-23 10:00:00 +06:00 in Dhaka
    expect(getDhakaDateKey(Date.parse("2026-12-23T04:00:00Z"))).toBe("2026-12-23");
  });

  it("filters morning group-stage matches strictly by DAYS and skips rest days and TBD_DAY", () => {
    // Wed Dec 23 10:00 AM Dhaka -> M01, M02, M03
    const wedMorning = getMorningMatches(Date.parse("2026-12-23T10:00:00+06:00"));
    expect(wedMorning.map((m) => m.id)).toEqual(["M01", "M02", "M03"]);

    const summary = buildMorningSummaryPayload("2026-12-23", wedMorning);
    expect(summary.title).toContain("3 Matches Today");
    expect(summary.title).toContain("৩টি ম্যাচ");
    expect(summary.url).toBe("/schedule");
    expect(summary.tag).toBe("sbt-morning-2026-12-23");

    // Thu Dec 24 (rest day, not in DAYS) -> empty
    expect(getMorningMatches(Date.parse("2026-12-24T10:00:00+06:00"))).toEqual([]);

    // Sun Dec 27 -> M10, M11, M12 (knockout TBD_DAY matches M13-M15 are never included)
    const sunMorning = getMorningMatches(Date.parse("2026-12-27T10:00:00+06:00"));
    expect(sunMorning.map((m) => m.id)).toEqual(["M10", "M11", "M12"]);

    // Even if a synthetic match exists on a date not in DAYS, it is skipped
    expect(
      getMorningMatches(Date.parse("2026-12-24T10:00:00+06:00"), [
        { id: "X1", no: 99, stage: "group", group: "A", day: "2026-12-24", slot: 1, teamA: "a1", teamB: "a2" },
      ]),
    ).toEqual([]);
  });

  it("detects prematch 25-35 minute window and ignores TBD_DAY and rest days", () => {
    // M01 starts at 2026-12-23T21:00:00+06:00
    const exactly30Min = getPrematchMatches(Date.parse("2026-12-23T20:30:00+06:00"));
    expect(exactly30Min.map((m) => m.def.id)).toEqual(["M01"]);
    expect(exactly30Min[0].minutesAway).toBe(30);

    const payload = buildPrematchPayload(exactly30Min[0]);
    expect(payload.title).toContain("Starts in 30 min");
    expect(payload.title).toContain("৩০ মিনিটে");
    expect(payload.url).toBe("/match/M01");
    expect(payload.tag).toBe("sbt-prematch-M01");

    // 25-min and 35-min inclusive boundaries
    expect(getPrematchMatches(Date.parse("2026-12-23T20:35:00+06:00")).map((m) => m.def.id)).toEqual(["M01"]);
    expect(getPrematchMatches(Date.parse("2026-12-23T20:25:00+06:00")).map((m) => m.def.id)).toEqual(["M01"]);

    // Outside window: 24 min and 36 min away
    expect(getPrematchMatches(Date.parse("2026-12-23T20:36:00+06:00"))).toEqual([]);
    expect(getPrematchMatches(Date.parse("2026-12-23T20:24:00+06:00"))).toEqual([]);

    // Slot 2 (M02 at 21:40+06:00) -> 30 min before is 21:10+06:00
    expect(getPrematchMatches(Date.parse("2026-12-23T21:10:00+06:00")).map((m) => m.def.id)).toEqual(["M02"]);

    // Rest day Thu Dec 24 -> always empty
    expect(getPrematchMatches(Date.parse("2026-12-24T20:30:00+06:00"))).toEqual([]);
  });
});
