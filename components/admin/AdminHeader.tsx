"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { NAV_SPRING } from "@/components/Skeleton";
import { useI18n, type Lang } from "@/lib/i18n";

/**
 * Focused top header rendered exclusively inside /admin and /admin/*.
 * Hides all public nav links and keeps only "← Public Site" (top-left) and the BN/EN toggle (top-right).
 */
export function AdminHeader() {
  const { lang, setLang, tr } = useI18n();
  const reduced = useReducedMotion();
  const transition = reduced ? { duration: 0 } : NAV_SPRING;
  const options: { id: Lang; label: string; aria: string }[] = [
    { id: "bn", label: "BN", aria: "Switch language to Bangla" },
    { id: "en", label: "EN", aria: "Switch language to English" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-3 py-1.5 sm:px-4 md:py-2">
        <Link
          href="/"
          className="inline-flex min-h-[44px] min-w-0 shrink items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface px-3.5 text-sm font-semibold text-fg transition hover:border-line-strong hover:bg-surface-2"
        >
          <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-volt" />
          <span>{tr.admin.backToPublic}</span>
        </Link>

        <div
          role="group"
          aria-label="Language"
          className="inline-flex shrink-0 items-center rounded-full border border-hairline bg-surface-2/90 p-0.5"
        >
          {options.map((opt) => {
            const active = lang === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLang(opt.id)}
                aria-pressed={active}
                aria-label={opt.aria}
                data-lang-btn={opt.id}
                className={`relative inline-flex min-h-[44px] min-w-[38px] cursor-pointer items-center justify-center rounded-full px-2.5 text-xs font-bold leading-none transition-colors ${
                  active ? "text-volt" : "text-muted hover:text-fg"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-lang-pill"
                    aria-hidden="true"
                    transition={transition}
                    className="absolute inset-0 rounded-full border border-volt-line/40 bg-volt-soft"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
