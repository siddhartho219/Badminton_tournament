"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_SPRING } from "@/components/Skeleton";
import { Badge } from "@/components/ui";
import { useTournament } from "@/lib/store";

type NavItem = {
  href: string;
  label: string;
  icon: "home" | "schedule" | "groups" | "bracket" | "history";
};

const LINKS: NavItem[] = [
  { href: "/", label: "হোম", icon: "home" },
  { href: "/schedule", label: "সূচি", icon: "schedule" },
  { href: "/groups", label: "গ্রুপ", icon: "groups" },
  { href: "/bracket", label: "নকআউট", icon: "bracket" },
  { href: "/history", label: "ইতিহাস", icon: "history" },
];

function NavIcon({ kind }: { kind: NavItem["icon"] }) {
  switch (kind) {
    case "home":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-[18px]" aria-hidden="true">
          <path d="M3 9.2 10 3l7 6.2V16.5a1 1 0 0 1-1 1h-4v-4.8H8v4.8H4a1 1 0 0 1-1-1V9.2Z" strokeLinejoin="round" />
        </svg>
      );
    case "schedule":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-[18px]" aria-hidden="true">
          <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
          <path d="M6.5 2.8v3.2M13.5 2.8v3.2M3 8.5h14" strokeLinecap="round" />
        </svg>
      );
    case "groups":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-[18px]" aria-hidden="true">
          <rect x="3" y="3.5" width="14" height="13" rx="2" />
          <path d="M3 8h14M3 12.2h14M8.2 8v8.5" strokeLinecap="round" />
        </svg>
      );
    case "bracket":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-[18px]" aria-hidden="true">
          <path d="M3 5h4.5v10H3M7.5 10h4M11.5 6.5h2v7h-2M13.5 10H17" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "history":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-[18px]" aria-hidden="true">
          <path d="M3.5 10a6.5 6.5 0 1 0 1.9-4.6L3.5 7.3M3.5 3.8v3.5H7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 6.8V10l2.4 1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function Nav() {
  const pathname = usePathname();
  const { t } = useTournament();
  const reduced = useReducedMotion();
  const indicatorTransition = reduced ? { duration: 0 } : NAV_SPRING;

  return (
    <>
      {/* Minimal top header: brand + live dot on mobile; full sticky nav bar on desktop */}
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-[15px] font-bold leading-[1.2] text-fg md:text-base"
          >
            <span aria-hidden className="inline-block size-2 rounded-full bg-volt" />
            <span>
              রামকানাই<span className="hidden min-[380px]:inline"> টুর্নামেন্ট</span>
            </span>
          </Link>

          {/* Desktop navigation (>= 768px) with sliding layoutId pill */}
          <nav aria-label="মূল মেনু" className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => {
              const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold leading-[1.2] transition-colors ${
                    active ? "text-volt" : "text-muted hover:text-fg"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-desktop-active"
                      aria-hidden="true"
                      transition={indicatorTransition}
                      className="absolute inset-0 -z-10 rounded-full border border-volt-line/35 bg-volt-soft"
                    />
                  )}
                  {l.label}
                </Link>
              );
            })}
          </nav>

          {/* Right live status slot */}
          <div className="flex shrink-0 items-center">
            {t.live ? (
              <Link
                href={`/match/${t.live.def.id}`}
                aria-label="লাইভ ম্যাচ দেখুন"
                className="inline-flex min-h-[44px] shrink-0 items-center"
              >
                <Badge variant="status" status="live" pulse className="px-2.5 py-1 md:px-3">
                  <span aria-hidden className="inline-block size-1.5 rounded-full bg-bg" />
                  লাইভ
                </Badge>
              </Link>
            ) : (
              <span className="hidden h-11 md:block" aria-hidden />
            )}
          </div>
        </div>
      </header>

      {/* Mobile fixed bottom floating tab bar (< 768px) */}
      <nav
        aria-label="মূল মেনু"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden"
      >
        <div className="nav-glass mx-auto grid max-w-md grid-cols-5 items-center rounded-2xl p-1">
          {LINKS.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[50px] min-w-[48px] flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl px-1 py-1.5 text-[11px] font-semibold leading-[1.2] transition-colors ${
                  active ? "text-volt" : "text-muted hover:text-fg"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-mobile-active"
                    aria-hidden="true"
                    transition={indicatorTransition}
                    className="absolute inset-0 -z-10 rounded-xl border border-volt-line/35 bg-volt-soft"
                  >
                    <span className="absolute inset-x-3 top-0 h-[2px] rounded-full bg-volt" />
                  </motion.span>
                )}
                <NavIcon kind={l.icon} />
                <span>{l.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
