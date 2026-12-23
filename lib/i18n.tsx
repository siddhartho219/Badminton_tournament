"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DAYS, TOURNAMENT } from "./config";
import { bn, dateBn, timeBn } from "./format";
import { TEAMS } from "./seed";
import type { MatchDef, Side, Team } from "./types";

export type Lang = "bn" | "en";

const LANG_KEY = "sbt:lang";

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Dictionary map of Bengali team names -> English transliterations (derived from TEAMS). */
export const TEAM_EN_MAP: Record<string, string> = Object.fromEntries(TEAMS.map((t) => [t.bn, t.en]));

const DICT = {
  bn: {
    skipToMain: "মূল অংশে যান",
    brandShort: "সিদ্ধিরগঞ্জ",
    brandFull: TOURNAMENT.shortBn,
    navLabel: "মূল মেনু",
    nav: {
      home: "হোম",
      schedule: "সূচি",
      groups: "গ্রুপ",
      bracket: "নকআউট",
      history: "ইতিহাস",
    },
    status: {
      live: "লাইভ",
      liveNow: "এখন চলছে",
      upcoming: "পরের ম্যাচ",
      done: "শেষ",
      coming: "আসছে",
      ongoing: "চলমান",
      tie: "টাই",
      groupDone: "গ্রুপ শেষ",
      tbd: "তারিখ পরে",
      tbdFull: "তারিখ ঘোষণা হবে",
    },
    hero: {
      eyebrow: "ব্যাডমিন্টন · ডাবলস · ২০২৬",
      titleLine1: "সিদ্ধিরগঞ্জ",
      titleLine2: "ব্যাডমিন্টন টুর্নামেন্ট",
      subtitle: "৮টি জুটি, দুই গ্রুপ, একটি ট্রফি। সূচি, লাইভ স্কোর আর প্রতি বছরের ইতিহাস এক জায়গায়।",
      championYear: "চ্যাম্পিয়ন ২০২৬",
      runnerUp: "রানার্স-আপ",
      viewLive: "লাইভ স্কোরবোর্ড দেখুন",
      startsAt: "শুরু",
      vs: "বনাম",
      match: "ম্যাচ",
      group: "গ্রুপ",
      sf: "সেমিফাইনাল",
      final: "ফাইনাল",
      groupStage: "গ্রুপ পর্ব",
      loadError: "সার্ভার থেকে ডেটা আনা যায়নি; সর্বশেষ সেভ করা তথ্য দেখানো হচ্ছে।",
      loadingMatch: "ম্যাচের তথ্য লোড হচ্ছে",
      loading: "লোড হচ্ছে…",
      started: "শুরুর সময় হয়ে গেছে",
      countdownLabel: "শুরুর কাউন্টডাউন",
      countdown: ["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"] as const,
      recentTitle: "সাম্প্রতিক ফলাফল",
      quick: {
        schedule: { title: "পুরো সূচি", sub: "কে কার বিপক্ষে, কখন" },
        groups: { title: "গ্রুপ টেবিল", sub: "কারা সেমিফাইনালের পথে" },
        bracket: { title: "নকআউট", sub: "সেমিফাইনাল ও ফাইনাল" },
      },
    },
    schedule: {
      eyebrow: "সূচি",
      title: "ম্যাচ সূচি",
      desc: "প্রতি ম্যাচ আনুমানিক ৩০ মিনিট (+ সর্বোচ্চ ১০ মিনিট বিরতি) · স্লট: রাত ৯:০০, ৯:৪০, ১০:২০।",
      earlyNote: "কোনো ম্যাচ আগেই শেষ হলে অতিরিক্ত ১০ মিনিট অপেক্ষা না করে পরের ম্যাচ সাথে সাথে শুরু হবে।",
      dayNavLabel: "দিনের সূচি",
      today: "আজ",
      doneCount: (d: number, total: number) => `${bn(d)}/${bn(total)} শেষ`,
      knockoutTitle: "নকআউট পর্ব",
      knockoutNote: "তারিখ ও সময় এখনো ঘোষণা করা হয়নি",
    },
    matchPage: {
      backLabel: "← সূচিতে ফিরুন",
      currentServe: "বর্তমান সার্ভ",
      livePlay: "খেলা চলছে",
      finished: "ম্যাচ শেষ",
      winner: "বিজয়ী",
    },
    groups: {
      eyebrow: "গ্রুপ পর্ব",
      title: "গ্রুপ টেবিল",
      desc: "প্রতি গ্রুপের সেরা ২ দল সেমিফাইনালে যাবে।",
      groupTitle: (g: string) => `গ্রুপ ${g}`,
      caption: (g: string) => `গ্রুপ ${g} পয়েন্ট টেবিল`,
      cols: {
        rank: "#",
        pair: "জুটি",
        playedShort: "খে",
        playedFull: "খেলা",
        wonShort: "জ",
        wonFull: "জয়",
        lostShort: "হা",
        lostFull: "হার",
        pdShort: "±",
        pdFull: "ব্যবধান",
        form: "ফর্ম",
      },
      winChar: "জ",
      lossChar: "হা",
      winWord: "জয়",
      lossWord: "হার",
      tieNote: "সব নিয়মেও সমান: প্লে-অফ লাগবে। অর্গানাইজার ফল জানালে সেমিফাইনালের জুটি ঠিক হবে।",
      legend: "ব্যবধান = পাওয়া পয়েন্ট − খাওয়া পয়েন্ট। সবুজ রেখার উপরের ২ দল সেমিফাইনালে। ফর্ম: জ = জয়, হা = হার।",
    },
    bracket: {
      eyebrow: "নকআউট",
      title: "সেমিফাইনাল ও ফাইনাল",
      desc: "গ্রুপ শেষ হলে জুটিগুলো নিজে থেকেই বসে যাবে।",
      sf1: "সেমিফাইনাল ১",
      sf2: "সেমিফাইনাল ২",
      final: "ফাইনাল",
      champion: "চ্যাম্পিয়ন",
      championPending: "ফাইনাল শেষ হলে এখানে দেখা যাবে।",
      runnerUp: "রানার্স-আপ",
    },
    history: {
      eyebrow: "ইতিহাস",
      title: "প্রতি বছরের চ্যাম্পিয়ন",
      desc: "এই বছরের টুর্নামেন্ট শেষ হলে এখানে জমা থাকবে, আর প্রতি বছর নতুন একটি সারি যোগ হবে।",
      prevYear: "আগের বছর",
      nextYear: "পরের বছর",
      timelineLabel: "মৌসুমের টাইমলাইন",
      comingDesc: "পরের বছর… আগামী মৌসুমের জন্য খালি।",
      champion: "চ্যাম্পিয়ন",
      runnerUp: "রানার্স-আপ",
      noChampion: "চ্যাম্পিয়ন এখনো ঠিক হয়নি।",
      emptySlot: "খালি স্লট",
      matchesDone: (d: number, total: number) => `${bn(d)}/${bn(total)} ম্যাচ শেষ`,
      seasonTag: (y: string) => `মৌসুম ${bn(y)}`,
      scrollHint: "ডানে স্ক্রল করে পরের বছর দেখুন →",
    },
    footer: {
      brand: TOURNAMENT.shortBn,
    },
    copyScore: {
      idle: "স্কোর কপি",
      copied: "কপি হয়েছে!",
      aria: "লাইভ স্কোর ও ম্যাচ লিংক কপি করুন",
    },
    push: {
      enable: "লাইভ অ্যালার্ট চালু করুন",
      enabled: "অ্যালার্ট চালু আছে",
      busy: "অপেক্ষা করুন…",
      hintDenied: "ব্রাউজার সেটিংস থেকে নোটিফিকেশন অনুমতি দিন।",
      hintIos: "iPhone-এ অ্যালার্ট পেতে Share → Add to Home Screen করুন।",
      hintUnconfigured: "পুশ অ্যালার্ট এখনো চালু করা হয়নি।",
      hintError: "অ্যালার্ট চালু করা যায়নি। আবার চেষ্টা করুন।",
      subLabel: "ম্যাচ শুরু, হোপ বল (১৩), গেম বল (১৪) ও ফাইনাল স্কোর।",
    },
  },
  en: {
    skipToMain: "Skip to main content",
    brandShort: "Siddhirganj",
    brandFull: TOURNAMENT.shortEn,
    navLabel: "Main menu",
    nav: {
      home: "Home",
      schedule: "Schedule",
      groups: "Groups",
      bracket: "Knockout",
      history: "History",
    },
    status: {
      live: "LIVE",
      liveNow: "LIVE NOW",
      upcoming: "UPCOMING",
      done: "FINISHED",
      coming: "UPCOMING",
      ongoing: "ONGOING",
      tie: "TIE",
      groupDone: "COMPLETED",
      tbd: "TBD",
      tbdFull: "Date TBD",
    },
    hero: {
      eyebrow: "Badminton · Doubles · 2026",
      titleLine1: "Siddhirganj",
      titleLine2: "Badminton Tournament",
      subtitle: "8 doubles pairs, 2 groups, 1 trophy. Schedule, live scores, and every season's history in one place.",
      championYear: "Champion 2026",
      runnerUp: "Runner-up",
      viewLive: "Open live scoreboard",
      startsAt: "Starts",
      vs: "vs",
      match: "Match",
      group: "Group",
      sf: "Semifinal",
      final: "Final",
      groupStage: "Group stage",
      loadError: "Could not reach server; showing last saved data.",
      loadingMatch: "Loading match details",
      loading: "Loading…",
      started: "Match start time reached",
      countdownLabel: "Start countdown",
      countdown: ["Days", "Hours", "Mins", "Secs"] as const,
      recentTitle: "Recent results",
      quick: {
        schedule: { title: "Schedule", sub: "Who plays whom & when" },
        groups: { title: "Groups", sub: "Standings & form guide" },
        bracket: { title: "Knockout", sub: "Semifinals & final" },
      },
    },
    schedule: {
      eyebrow: "Schedule",
      title: "Match Schedule",
      desc: "Est. 30 min per match (+ up to 10 min changeover) · Slots: 9:00 PM, 9:40 PM, 10:20 PM.",
      earlyNote: "If a match finishes early, the next starts immediately without waiting for the extra 10 minutes.",
      dayNavLabel: "Match days",
      today: "Today",
      doneCount: (d: number, total: number) => `${d}/${total} done`,
      knockoutTitle: "Knockout Stage",
      knockoutNote: "Date & time to be announced",
    },
    matchPage: {
      backLabel: "← Back to schedule",
      currentServe: "Serving now",
      livePlay: "Match in progress",
      finished: "Match finished",
      winner: "Winner",
    },
    groups: {
      eyebrow: "Group stage",
      title: "Group Standings",
      desc: "Top 2 pairs from each group advance to the semifinals.",
      groupTitle: (g: string) => `Group ${g}`,
      caption: (g: string) => `Group ${g} standings table`,
      cols: {
        rank: "#",
        pair: "Pair",
        playedShort: "P",
        playedFull: "Played",
        wonShort: "W",
        wonFull: "Won",
        lostShort: "L",
        lostFull: "Lost",
        pdShort: "±",
        pdFull: "Diff",
        form: "Form",
      },
      winChar: "W",
      lossChar: "L",
      winWord: "Win",
      lossWord: "Loss",
      tieNote: "Still tied on all tiebreakers: a play-off is required. Organizers will confirm semifinalists.",
      legend: "Diff = Points for − Points against. Top 2 above the green line advance. Form: W = Win, L = Loss.",
    },
    bracket: {
      eyebrow: "Knockout",
      title: "Semifinals & Final",
      desc: "Teams populate automatically once group play finishes.",
      sf1: "Semifinal 1",
      sf2: "Semifinal 2",
      final: "Final",
      champion: "Champion",
      championPending: "Will appear here once the final concludes.",
      runnerUp: "Runner-up",
    },
    history: {
      eyebrow: "History",
      title: "Champions by Year",
      desc: "Once this season concludes, results stay archived here as new seasons are added each year.",
      prevYear: "Previous year",
      nextYear: "Next year",
      timelineLabel: "Season timeline",
      comingDesc: "Next year… open slot for the upcoming season.",
      champion: "Champion",
      runnerUp: "Runner-up",
      noChampion: "Champion not decided yet.",
      emptySlot: "Open slot",
      matchesDone: (d: number, total: number) => `${d}/${total} matches done`,
      seasonTag: (y: string) => `Season ${y}`,
      scrollHint: "Scroll right for upcoming seasons →",
    },
    footer: {
      brand: TOURNAMENT.shortEn,
    },
    copyScore: {
      idle: "Copy Score",
      copied: "Copied!",
      aria: "Copy live score and match link",
    },
    push: {
      enable: "Enable Live Alerts",
      enabled: "Alerts On",
      busy: "Please wait…",
      hintDenied: "Notifications are blocked. Allow them in browser settings.",
      hintIos: "On iPhone, tap Share → Add to Home Screen for alerts.",
      hintUnconfigured: "Live alerts are not configured yet.",
      hintError: "Could not enable alerts. Please try again.",
      subLabel: "Match start, hope ball (13), game ball (14), and final.",
    },
  },
} as const;

export type Dict = (typeof DICT)["bn"] | (typeof DICT)["en"];

export function timeEn(ms: number): string {
  const d = new Date(ms + 6 * 3600_000);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function dateEn(day: string): string {
  const [, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS_EN[m - 1]}`;
}

export function translatePlaceholder(src: NonNullable<MatchDef["from"]>["a"], lang: Lang): string {
  if (lang === "bn") {
    if (src.kind === "rank") return `গ্রুপ ${src.group} · ${src.rank === 1 ? "১ম" : "২য়"}`;
    return `ম্যাচ ${bn(Number(src.match.slice(1)))}-এর বিজয়ী`;
  }
  if (src.kind === "rank") return `Group ${src.group} · ${src.rank === 1 ? "1st" : "2nd"}`;
  return `Winner of Match ${Number(src.match.slice(1))}`;
}

export function formatTeam(
  team: Team | null,
  placeholder: string,
  lang: Lang,
  def?: MatchDef,
  side?: Side,
): string {
  if (team) return lang === "en" ? team.en : team.bn;
  if (def?.from && side) return translatePlaceholder(def.from[side], lang);
  return placeholder;
}

interface I18nCtx {
  lang: Lang;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
  tr: Dict;
  digits: (v: number | string) => string;
  formatTime: (ms: number) => string;
  formatDate: (day: string) => string;
  dayName: (date: string, full?: boolean) => string;
  teamText: (team: Team | null, placeholder: string, def?: MatchDef, side?: Side) => string;
  teamNameByString: (bnName: string) => string;
}

const I18nContext = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("bn");

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const stored = localStorage.getItem(LANG_KEY);
        if (stored === "en" || stored === "bn") {
          setLangState(stored);
        }
      } catch {
        /* ignore blocked storage */
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* ignore blocked storage */
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next = prev === "bn" ? "en" : "bn";
      try {
        localStorage.setItem(LANG_KEY, next);
      } catch {
        /* ignore blocked storage */
      }
      return next;
    });
  }, []);

  const value = useMemo<I18nCtx>(
    () => ({
      lang,
      setLang,
      toggleLang,
      tr: DICT[lang],
      digits: (v) => (lang === "bn" ? bn(v) : String(v)),
      formatTime: (ms) => (lang === "bn" ? timeBn(ms) : timeEn(ms)),
      formatDate: (day) => (lang === "bn" ? dateBn(day) : dateEn(day)),
      dayName: (date, full = false) => {
        const info = DAYS.find((d) => d.date === date);
        if (!info) return date;
        return lang === "bn" ? info.bn : full ? info.fullEn : info.en;
      },
      teamText: (team, placeholder, def, side) => formatTeam(team, placeholder, lang, def, side),
      teamNameByString: (bnName) => (lang === "en" ? (TEAM_EN_MAP[bnName] ?? bnName) : bnName),
    }),
    [lang, setLang, toggleLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nCtx {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
