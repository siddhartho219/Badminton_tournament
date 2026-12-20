import { DAYS } from "./config";
import type { Team } from "./types";

const DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

/** 12 -> "১২" */
export const bn = (v: number | string): string => String(v).replace(/\d/g, (d) => DIGITS[Number(d)]);

/** Epoch ms -> "বিকেল ৫:০০" in Dhaka time (UTC+6, no DST). */
export function timeBn(ms: number): string {
  const d = new Date(ms + 6 * 3600_000);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const period = h < 5 ? "রাত" : h < 12 ? "সকাল" : h < 16 ? "দুপুর" : h < 18 ? "বিকেল" : h < 20 ? "সন্ধ্যা" : "রাত";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${bn(h12)}:${bn(String(m).padStart(2, "0"))}`;
}

/** "2026-12-23" -> "২৩ ডিসেম্বর" */
export function dateBn(day: string): string {
  const [, m, d] = day.split("-").map(Number);
  return `${bn(d)} ${MONTHS[m - 1]}`;
}

export const dayInfo = (date: string) => DAYS.find((d) => d.date === date);

export const teamName = (team: Team | null, placeholder: string): string => team?.bn ?? placeholder;

/** ms -> {d,h,m,s} (never negative) */
export function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}
