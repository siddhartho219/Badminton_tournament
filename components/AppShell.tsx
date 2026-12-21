"use client";

import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { useI18n } from "@/lib/i18n";
import { EASE_BROADCAST } from "@/lib/motion";

/**
 * Switches between normal site chrome (skip link, Nav, constrained main, footer)
 * and distraction-free full-screen mode on `/tv`.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { tr } = useI18n();
  const reduced = useReducedMotion();
  const isTv = pathname === "/tv" || pathname.startsWith("/tv/");

  if (isTv) {
    return (
      <main id="main-content" className="min-h-screen w-full overflow-x-clip px-4 py-4 outline-none sm:px-8 sm:py-6">
        {children}
      </main>
    );
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-volt focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-bg"
      >
        {tr.skipToMain}
      </a>
      <Nav />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12 pt-6 outline-none md:pb-20 md:pt-8"
      >
        {reduced ? (
          children
        ) : (
          <motion.div
            key={pathname}
            initial={{ opacity: 0.92, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_BROADCAST }}
          >
            {children}
          </motion.div>
        )}
      </main>
      <footer className="border-t border-line pb-[calc(6.25rem+env(safe-area-inset-bottom))] pt-5 text-center text-xs leading-relaxed text-muted md:py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4">
          <span>{tr.footer.brand}</span>
          <span aria-hidden className="text-line-strong">·</span>
          <span>
            Developed by{" "}
            <a
              href="https://siddartho.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[28px] items-center font-medium text-fg/80 underline-offset-4 transition-colors hover:text-volt hover:underline"
            >
              Siddartho Sarker
            </a>
          </span>
          <span aria-hidden className="text-line-strong">·</span>
          <a
            href="https://wa.me/8801875943580"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp 01875943580"
            className="inline-flex min-h-[28px] items-center tabular-nums font-medium text-fg/80 underline-offset-4 transition-colors hover:text-volt hover:underline"
          >
            WhatsApp: 01875943580
          </a>
        </div>
      </footer>
    </>
  );
}
