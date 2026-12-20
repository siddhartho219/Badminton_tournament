export const SEASON = "2026";

export const TOURNAMENT = {
  bn: "শ্রী শ্রী রামকানাই টুর্নামেন্ট",
  shortBn: "রামকানাই টুর্নামেন্ট",
  en: "Sree Sree Ramkanai Tournament",
};

export const TZ_OFFSET = "+06:00"; // Asia/Dhaka
export const MATCH_MINUTES = 30;

/**
 * PLACEHOLDER start times: edit `start` (24h, Dhaka time) to the real ones.
 * Dates assume the tournament starts Wednesday 23 Dec 2026.
 */
export const DAYS = [
  { date: "2026-12-23", bn: "বুধবার", accent: "#3b82f6", start: "17:00" },
  { date: "2026-12-25", bn: "শুক্রবার", accent: "#ef4444", start: "17:00" },
  { date: "2026-12-26", bn: "শনিবার", accent: "#22c55e", start: "17:00" },
  { date: "2026-12-27", bn: "রবিবার", accent: "#a855f7", start: "17:00" },
] as const;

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
