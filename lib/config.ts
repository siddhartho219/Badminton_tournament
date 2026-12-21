export const SEASON = "2026";

export const TOURNAMENT = {
  bn: "সিদ্ধিরগঞ্জ ব্যাডমিন্টন টুর্নামেন্ট",
  shortBn: "সিদ্ধিরগঞ্জ ব্যাডমিন্টন",
  en: "Siddhirganj Badminton Tournament",
  shortEn: "Siddhirganj Badminton",
};

export const TZ_OFFSET = "+06:00"; // Asia/Dhaka
export const MATCH_MINUTES = 30;
export const MATCH_GAP_MINUTES = 10;

/**
 * Poster match days starting 9:00 PM (21:00 Dhaka time).
 * Estimated slots: 9:00 PM, 9:40 PM, 10:20 PM (30m match + up to 10m changeover).
 */
export const DAYS = [
  { date: "2026-12-23", bn: "বুধবার", en: "Wed", fullEn: "Wednesday", accent: "#3b82f6", start: "21:00" },
  { date: "2026-12-25", bn: "শুক্রবার", en: "Fri", fullEn: "Friday", accent: "#ef4444", start: "21:00" },
  { date: "2026-12-26", bn: "শনিবার", en: "Sat", fullEn: "Saturday", accent: "#22c55e", start: "21:00" },
  { date: "2026-12-27", bn: "রবিবার", en: "Sun", fullEn: "Sunday", accent: "#a855f7", start: "21:00" },
] as const;

/** Sentinel day key for matches whose date & time are not yet announced (e.g. knockouts). */
export const TBD_DAY = "TBD";

/** Callout names at 13 and 14 points. Edit here if the wording changes. */
export const LABELS = {
  hope: { bn: "হোপ বল", en: "Hope ball" },
  gameBall: { bn: "গেম বল", en: "Game ball" },
};

/** UI hint only. The real protection is in firestore.rules. */
export const ORGANIZER_EMAILS = (process.env.NEXT_PUBLIC_ORGANIZER_EMAILS ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
