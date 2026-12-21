"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";

/**
 * Switches between normal site chrome (skip link, Nav, constrained main, footer)
 * and distraction-free full-screen mode on `/tv`.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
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
        মূল অংশে যান
      </a>
      <Nav />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-8 outline-none">
        {children}
      </main>
      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        রামকানাই টুর্নামেন্ট · প্রতি বছরের ইতিহাস এখানেই
      </footer>
    </>
  );
}
