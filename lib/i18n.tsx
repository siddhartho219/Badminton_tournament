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
      postponed: "স্থগিত",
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
    matchMeta: {
      originally: "পূর্বনির্ধারিত:",
      startedAt: "শুরু হয়েছে:",
      originalDeclared: "মূল নির্ধারিত সময়:",
      actualStarted: "প্রকৃত শুরু:",
      notRecorded: "সংরক্ষিত নেই",
      notStartedYet: "এখনো শুরু হয়নি",
    },
    groups: {
      eyebrow: "গ্রুপ পর্ব",
      title: "গ্রুপ টেবিল",
      homeTitle: "গ্রুপ পয়েন্ট টেবিল",
      fullTable: "পূর্ণ টেবিল →",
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
        ptsShort: "পয়ে.",
        ptsFull: "পয়েন্ট",
        form: "ফর্ম",
      },
      winChar: "জ",
      lossChar: "হা",
      winWord: "জয়",
      lossWord: "হার",
      tieNote: "সব নিয়মেও সমান: প্লে-অফ লাগবে। অর্গানাইজার ফল জানালে সেমিফাইনালের জুটি ঠিক হবে।",
      homeLegend: "পয়েন্ট: প্রতি জয়ে +১, প্রতি হারে −১। সবুজ চিহ্নিত সেরা ২ দল সেমিফাইনালে।",
      legend: "পয়েন্ট: প্রতি জয়ে +১, প্রতি হারে −১। ব্যবধান = পাওয়া পয়েন্ট − খাওয়া পয়েন্ট। সবুজ রেখার উপরের ২ দল সেমিফাইনালে। ফর্ম: জ = জয়, হা = হার।",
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
    tv: {
      label: "টিভি",
      aria: "টিভি মোড (পূর্ণ স্ক্রিন স্কোরবোর্ড) খুলুন",
    },
    hot: {
      liveBadge: "লাইভ",
      hotBadge: "হট",
      liveText: (a: string, b: string, sa: number, sb: number) =>
        `এখন চলছে · ${a} বনাম ${b} (${sa}–${sb})`,
      latestText: (winner: string, loser: string, sa: number, sb: number) =>
        `সর্বশেষ · ${winner} জিতেছে ${sa}–${sb} (${loser})`,
      postponedText: (no: number) => `আপডেট · ম্যাচ ${bn(no)} স্থগিত হয়েছে`,
      rescheduledText: (no: number) => `আপডেট · ম্যাচ ${bn(no)} এর সময় পরিবর্তন হয়েছে`,
      tonightText: (a: string, b: string, time: string) =>
        `আজ রাতে · পরের ম্যাচ ${a} বনাম ${b} (${time})`,
      tonightTbdText: (a: string, b: string) =>
        `পরের ম্যাচ · ${a} বনাম ${b}`,
    },
    hotCarousel: {
      liveTitle: "লাইভ ম্যাচ",
      latestTitle: "সর্বশেষ ফলাফল",
      groupATitle: "গ্রুপ A",
      groupBTitle: "গ্রুপ B",
      knockoutTitle: "নকআউট",
      upNextTitle: "পরের ম্যাচ",
      pause: "বিরতি দিন",
      play: "চালু করুন",
      slideAria: (n: number, total: number) => `স্লাইড ${bn(n)}/${bn(total)}`,
      wlShort: "জ–হা",
      ptsShort: "পয়ে.",
      noMatches: "এখনো কোনো ফলাফল নেই।",
      allDone: "টুর্নামেন্ট সম্পন্ন হয়েছে।",
      sf1: "সেমি ১",
      sf2: "সেমি ২",
      final: "ফাইনাল",
    },
    admin: {
      backToPublic: "← পাবলিক সাইট",
      backToAllMatches: "← সব ম্যাচ",
      eyebrow: "অর্গানাইজার কনসোল",
      title: "ম্যাচ কন্ট্রোল সেন্টার",
      subtitle: "স্কোর আপডেট, সার্ভ ট্র্যাকিং ও নকআউট নিয়ন্ত্রণ এক জায়গায়।",
      tvBoard: "টিভি বোর্ড",
      tvShort: "টিভি",
      logout: "লগআউট",
      loginTitle: "অর্গানাইজার লগইন",
      loginDenied: (email: string) =>
        `${email} — এই ইমেইলের স্কোর আপডেটের অনুমতি নেই। অনুমোদিত অর্গানাইজার অ্যাকাউন্ট দিয়ে লগইন করুন।`,
      loginDesc: "স্কোরবোর্ড ও লাইভ আপডেট নিয়ন্ত্রণ করতে শুধু অনুমোদিত অর্গানাইজার ঢুকতে পারবেন।",
      loginGoogle: "Google দিয়ে লগইন",
      localModeLabel: "লোকাল মোড:",
      localModeBody: "Firebase সেট করা নেই, তাই স্কোর শুধু এই ব্রাউজারে সেভ হচ্ছে। অন্য কেউ দেখতে পাবে না।",
      clearLocal: "লোকাল ডেটা মুছুন",
      clearLocalConfirm: "সব মুছে ফেলুন",
      cancel: "বাতিল",
      confirmReset: "নিশ্চিত রিসেট",
      loadingLabel: "লোড হচ্ছে",
      kpiLive: "লাইভ ম্যাচ",
      kpiDone: "সম্পন্ন",
      kpiRemaining: "বাকি ম্যাচ",
      kpiRallies: "র‍্যালি লগ",
      progressDone: (pct: number) => `${bn(pct)}% শেষ`,
      featuredLiveCta: "লাইভ স্কোরবোর্ড খুলুন",
      featuredNextCta: "ম্যাচ কন্ট্রোল খুলুন",
      featuredSetupCta: "জুটি নির্ধারণ করুন",
      featuredRallies: (n: number) => `মোট ${bn(n)} র‍্যালি`,
      featuredServe: (name: string) => `সার্ভ: ${name}`,
      featuredNextHint: "প্রথম সার্ভ বেছে ম্যাচ শুরু করতে নিচের বাটনে ট্যাপ করুন।",
      featuredLockedHint: "গ্রুপ পর্ব শেষ হলে বা হাতে জুটি বসালে স্কোর দেওয়া যাবে।",
      tournamentDone: "টুর্নামেন্ট সম্পন্ন",
      championLabel: (name: string) => `চ্যাম্পিয়ন: ${name}`,
      runnerUpLabel: (name: string) => `রানার্স-আপ: ${name}`,
      knockoutResults: "নকআউট ফলাফল",
      customDayNote: "নতুন নির্ধারিত তারিখ",
      knockoutTitle: "নকআউট পর্ব",
      knockoutNote: "তারিখ ও সময় পরে ঘোষণা",
      rowTeamsPending: "জুটি বাকি",
      rowRallies: (n: number) => `${bn(n)} র‍্যালি`,
      rowActionLive: "স্কোর করুন",
      rowActionDone: "দেখুন",
      rowActionStart: "শুরু করুন",
      rowActionSetup: "জুটি ঠিক করুন",
      rowRescheduled: "পরিবর্তিত",
      scoreboardAria: "স্কোরবোর্ড",
      pointsAria: "পয়েন্ট নিয়ন্ত্রণ",
      cannotScore: "দুই জুটি ঠিক না হওয়া পর্যন্ত স্কোর দেওয়া যাবে না। নিচের অংশ থেকে জুটি ঠিক করুন বা গ্রুপ পর্ব শেষ হওয়ার অপেক্ষা করুন।",
      serveLabel: (idx?: number | null) => (idx ? `সার্ভ ${bn(idx)}/২` : "সার্ভ"),
      hopeBall: "হোপ বল",
      gameBall: "গেম বল",
      winnerBadge: "বিজয়ী",
      firstServerTitle: "প্রথম সার্ভ কে করবে?",
      firstServerRules: "নিয়ম: ২ সার্ভ পরপর সার্ভ বদলাবে · ১৫ পয়েন্টে জয় · ১৪ পয়েন্টে হারলে ১৩-এ নেমে যাবে।",
      firstServerSelected: "প্রথম সার্ভ ✓",
      firstServerPick: "নির্বাচন করুন",
      startMatch: "ম্যাচ শুরু",
      servingBadge: "সার্ভিং",
      pairA: "জুটি A",
      pairB: "জুটি B",
      pointAria: (name: string) => `${name} +1 পয়েন্ট`,
      undo: "↶ শেষ পয়েন্ট বাতিল",
      matchFinished: (name: string) => `ম্যাচ শেষ: বিজয়ী ${name}`,
      matchFinishedHint: "ভুল হলে শেষ পয়েন্ট বাতিল করে আবার খেলা চালু করুন।",
      clearManual: "হাতে লেখা স্কোর মুছুন",
      backToControl: "ম্যাচ কন্ট্রোলে ফিরুন",
      saving: "সেভ হচ্ছে…",
      resetMatch: "ম্যাচ রিসেট",
      rallyTapeTitle: "র‍্যালি টেপ",
      rallyTapeManual: "হাতে লেখা চূড়ান্ত স্কোর — র‍্যালি টেপ নেই।",
      rallyTapeTotal: (n: number) => `মোট ${bn(n)}`,
      rallyTapeEmpty: "পয়েন্ট যোগ হলে সর্বশেষ র‍্যালি সবার আগে এখানে দেখা যাবে।",
      rallyTapePenalty: (name: string) => `পেনাল্টি: ${name} ১৪→১৩ এ নেমেছে`,
      pushLocalOff: "পুশ বন্ধ (লোকাল)",
      pushReady: "পুশ অ্যালার্ট প্রস্তুত",
      pushSending: (label: string) => `পুশ যাচ্ছে: ${label}…`,
      pushSent: (label: string) => `পুশ গেছে: ${label}`,
      pushError: (label: string) => `পুশ যায়নি: ${label}`,
      pushMilestoneStart: "ম্যাচ শুরু",
      pushMilestoneHope: "১৩ পয়েন্ট",
      pushMilestoneGameBall: "১৪ পয়েন্ট",
      pushMilestoneFinal: "ম্যাচ শেষ",
      knockoutTeamTitle: "নকআউট জুটি নির্ধারণ / পরিবর্তন",
      knockoutTeamHint: "খালি রাখলে গ্রুপ ফল থেকে নিজে বসবে; প্লে-অফের পরে এখানে হাতে বসান।",
      firstPair: "প্রথম জুটি",
      secondPair: "দ্বিতীয় জুটি",
      firstPairAria: "প্রথম জুটি নির্বাচন",
      secondPairAria: "দ্বিতীয় জুটি নির্বাচন",
      autoOption: (ph: string) => `অটো · ${ph}`,
      resetTeams: "জুটি রিসেট",
      resetTeamsConfirm: "নিশ্চিত রিসেট",
      manualSummary: "শুধু চূড়ান্ত স্কোর লিখবেন?",
      scoreLabel: (name: string) => `${name} স্কোর`,
      save: "সেভ",
      invalidScore: "স্কোর ঠিক নয়: একজনের ১৫, অন্যজনের ০ থেকে ১৩ হতে হবে।",
      rescheduleTitle: "সময় পরিবর্তন / স্থগিত",
      rescheduleHint: "যেকোনো ম্যাচের তারিখ বা সময় বদলান (নতুন তারিখ দিলে আলাদা দিন হিসেবে দেখা যাবে)।",
      rescheduleDate: "তারিখ",
      rescheduleTime: "সময় (ঢাকা)",
      reschedulePostponedToggle: "স্থগিত হিসেবে চিহ্নিত করুন",
      rescheduleSave: "সময় সেভ করুন",
      rescheduleClear: "আগের সময়ে ফিরুন",
      rescheduleClearConfirm: "নিশ্চিত রিসেট",
      rescheduleSaved: "সময়সূচি আপডেট হয়েছে।",
      rescheduleCleared: "মূল সময়সূচি ফিরে এসেছে।",
      rescheduleInvalidDate: "সঠিক তারিখ দিন (YYYY-MM-DD)।",
      rescheduleNextTitle: (matchNo: number, nameA: string, nameB: string) =>
        `পরের ম্যাচ: ম্যাচ ${bn(matchNo)} (${nameA} বনাম ${nameB})`,
      rescheduleNextHint: "এই ম্যাচটি স্থগিত করলে পরের ম্যাচের জন্য দ্রুত একটি ব্যবস্থা বেছে নিন:",
      rescheduleSwap: "স্থগিত সময়ে বদল করুন",
      rescheduleSwapDesc: "দুই ম্যাচের সময় পরস্পর অদলবদল হবে।",
      reschedulePullForward: "বর্তমান সময়ে শুরু করুন",
      reschedulePullForwardDesc: "পরের ম্যাচটি এগিয়ে বর্তমান সময়ে আসবে এবং এই ম্যাচ স্থগিত হবে।",
      rescheduleCustomNext: "পরের ম্যাচের আলাদা তারিখ ও সময়",
      rescheduleApplyCustomNext: "পরের ম্যাচের সময় সেভ",
      rescheduleNoNext: "এই দিনে পরে কোনো নির্ধারিত ম্যাচ নেই।",
      rescheduleCurrent: "বর্তমান:",
      rescheduleOriginal: "মূল:",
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
      postponed: "POSTPONED",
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
    matchMeta: {
      originally: "Originally:",
      startedAt: "Started:",
      originalDeclared: "Original declared:",
      actualStarted: "Actual started:",
      notRecorded: "Not recorded",
      notStartedYet: "Not started yet",
    },
    groups: {
      eyebrow: "Group stage",
      title: "Group Standings",
      homeTitle: "Group Standings",
      fullTable: "Full Table →",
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
        ptsShort: "Pts",
        ptsFull: "Pts",
        form: "Form",
      },
      winChar: "W",
      lossChar: "L",
      winWord: "Win",
      lossWord: "Loss",
      tieNote: "Still tied on all tiebreakers: a play-off is required. Organizers will confirm semifinalists.",
      homeLegend: "Points: +1 per win, −1 per loss. Top 2 highlighted pairs advance to the semifinals.",
      legend: "Points: +1 per win, −1 per loss. Diff = Points for − Points against. Top 2 above the green line advance. Form: W = Win, L = Loss.",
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
    tv: {
      label: "TV",
      aria: "Open TV mode (full-screen scoreboard)",
    },
    hot: {
      liveBadge: "LIVE",
      hotBadge: "HOT",
      liveText: (a: string, b: string, sa: number, sb: number) =>
        `LIVE NOW · ${a} vs ${b} (${sa}–${sb})`,
      latestText: (winner: string, loser: string, sa: number, sb: number) =>
        `LATEST · ${winner} won ${sa}–${sb} vs ${loser}`,
      postponedText: (no: number) => `UPDATE · Match ${no} postponed`,
      rescheduledText: (no: number) => `UPDATE · Match ${no} rescheduled`,
      tonightText: (a: string, b: string, time: string) =>
        `TONIGHT · Next match ${a} vs ${b} at ${time}`,
      tonightTbdText: (a: string, b: string) =>
        `UP NEXT · ${a} vs ${b}`,
    },
    hotCarousel: {
      liveTitle: "LIVE MATCH",
      latestTitle: "LATEST RESULT",
      groupATitle: "GROUP A",
      groupBTitle: "GROUP B",
      knockoutTitle: "KNOCKOUT",
      upNextTitle: "UP NEXT",
      pause: "Pause carousel",
      play: "Play carousel",
      slideAria: (n: number, total: number) => `Slide ${n} of ${total}`,
      wlShort: "W–L",
      ptsShort: "Pts",
      noMatches: "No results yet.",
      allDone: "Tournament complete.",
      sf1: "SF1",
      sf2: "SF2",
      final: "Final",
    },
    admin: {
      backToPublic: "← Public Site",
      backToAllMatches: "← All matches",
      eyebrow: "Organizer Console",
      title: "Match Control Center",
      subtitle: "Live scoring, serve tracking, schedule & knockout control in one place.",
      tvBoard: "TV Board",
      tvShort: "TV",
      logout: "Sign out",
      loginTitle: "Organizer Sign In",
      loginDenied: (email: string) =>
        `${email} is not authorized to update scores. Please sign in with an approved organizer account.`,
      loginDesc: "Only authorized organizers can access live scoring and match controls.",
      loginGoogle: "Sign in with Google",
      localModeLabel: "Local mode:",
      localModeBody: "Firebase is not configured, so scores are saved only in this browser.",
      clearLocal: "Clear local data",
      clearLocalConfirm: "Delete all",
      cancel: "Cancel",
      confirmReset: "Confirm reset",
      loadingLabel: "Loading",
      kpiLive: "Live matches",
      kpiDone: "Completed",
      kpiRemaining: "Remaining",
      kpiRallies: "Rallies logged",
      progressDone: (pct: number) => `${pct}% done`,
      featuredLiveCta: "Open live scoreboard",
      featuredNextCta: "Open match control",
      featuredSetupCta: "Assign pairs",
      featuredRallies: (n: number) => `${n} rallies`,
      featuredServe: (name: string) => `Serve: ${name}`,
      featuredNextHint: "Pick the first server and start the match inside the console.",
      featuredLockedHint: "Scoring unlocks once group play finishes or pairs are assigned manually.",
      tournamentDone: "Tournament Complete",
      championLabel: (name: string) => `Champion: ${name}`,
      runnerUpLabel: (name: string) => `Runner-up: ${name}`,
      knockoutResults: "Knockout results",
      customDayNote: "Rescheduled date",
      knockoutTitle: "Knockout Stage",
      knockoutNote: "Date & time TBD",
      rowTeamsPending: "Pairs TBD",
      rowRallies: (n: number) => `${n} rallies`,
      rowActionLive: "Score now",
      rowActionDone: "View",
      rowActionStart: "Start",
      rowActionSetup: "Set pairs",
      rowRescheduled: "Moved",
      scoreboardAria: "Scoreboard",
      pointsAria: "Point controls",
      cannotScore: "Assign both pairs before scoring, or wait for group play to resolve them.",
      serveLabel: (idx?: number | null) => (idx ? `Serve ${idx}/2` : "Serve"),
      hopeBall: "Hope Ball",
      gameBall: "Game Ball",
      winnerBadge: "Winner",
      firstServerTitle: "Who serves first?",
      firstServerRules: "Rules: serve swaps every 2 rallies · first to 15 wins · losing at 14 drops back to 13.",
      firstServerSelected: "First serve ✓",
      firstServerPick: "Select",
      startMatch: "Start match",
      servingBadge: "Serving",
      pairA: "Pair A",
      pairB: "Pair B",
      pointAria: (name: string) => `${name} +1 point`,
      undo: "↶ Undo last point",
      matchFinished: (name: string) => `Match finished: ${name} wins`,
      matchFinishedHint: "Made a mistake? Undo the last point to reopen scoring.",
      clearManual: "Clear manual score",
      backToControl: "Back to control center",
      saving: "Saving…",
      resetMatch: "Reset match",
      rallyTapeTitle: "Rally Tape",
      rallyTapeManual: "Manual final score — no rally tape recorded.",
      rallyTapeTotal: (n: number) => `${n} total`,
      rallyTapeEmpty: "Latest rallies will appear here first once scoring begins.",
      rallyTapePenalty: (name: string) => `Penalty: ${name} dropped 14→13`,
      pushLocalOff: "Push off (local)",
      pushReady: "Push alerts ready",
      pushSending: (label: string) => `Sending push: ${label}…`,
      pushSent: (label: string) => `Push sent: ${label}`,
      pushError: (label: string) => `Push failed: ${label}`,
      pushMilestoneStart: "Start",
      pushMilestoneHope: "13 points",
      pushMilestoneGameBall: "14 points",
      pushMilestoneFinal: "Final",
      knockoutTeamTitle: "Knockout Pair Override",
      knockoutTeamHint: "Leave empty to auto-fill from group results; set manually after play-offs.",
      firstPair: "First pair",
      secondPair: "Second pair",
      firstPairAria: "Select first pair",
      secondPairAria: "Select second pair",
      autoOption: (ph: string) => `Auto · ${ph}`,
      resetTeams: "Reset Teams",
      resetTeamsConfirm: "Confirm reset",
      manualSummary: "Enter final score only?",
      scoreLabel: (name: string) => `${name} score`,
      save: "Save",
      invalidScore: "Invalid score: winner must be 15 and loser between 0 and 13.",
      rescheduleTitle: "Reschedule / Postpone",
      rescheduleHint: "Change date or time for any match (new dates automatically create their own day section).",
      rescheduleDate: "Date",
      rescheduleTime: "Time (Dhaka)",
      reschedulePostponedToggle: "Mark as postponed",
      rescheduleSave: "Save schedule",
      rescheduleClear: "Restore original",
      rescheduleClearConfirm: "Confirm restore",
      rescheduleSaved: "Schedule updated.",
      rescheduleCleared: "Original schedule restored.",
      rescheduleInvalidDate: "Enter a valid date (YYYY-MM-DD).",
      rescheduleNextTitle: (matchNo: number, nameA: string, nameB: string) =>
        `Next match: M${matchNo} (${nameA} vs ${nameB})`,
      rescheduleNextHint: "Quick actions for the next match when postponing this slot:",
      rescheduleSwap: "Replace with postponed time",
      rescheduleSwapDesc: "Swap times between this match and the next match.",
      reschedulePullForward: "Start at current time",
      reschedulePullForwardDesc: "Pull the next match into this time slot and mark this one postponed.",
      rescheduleCustomNext: "Pick custom date & time",
      rescheduleApplyCustomNext: "Save next match time",
      rescheduleNoNext: "No later scheduled match on this day.",
      rescheduleCurrent: "Current:",
      rescheduleOriginal: "Original:",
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

const WEEKDAYS_BN = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const WEEKDAYS_EN_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_EN_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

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
        if (info) return lang === "bn" ? info.bn : full ? info.fullEn : info.en;
        const parsed = Date.parse(`${date}T12:00:00+06:00`);
        if (Number.isNaN(parsed)) return date;
        const wd = new Date(parsed + 6 * 3600_000).getUTCDay();
        return lang === "bn" ? WEEKDAYS_BN[wd] : full ? WEEKDAYS_EN_FULL[wd] : WEEKDAYS_EN_SHORT[wd];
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
