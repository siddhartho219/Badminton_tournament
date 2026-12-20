"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTournament } from "@/lib/store";

const LINKS = [
  { href: "/", label: "হোম" },
  { href: "/schedule", label: "সূচি" },
  { href: "/groups", label: "গ্রুপ" },
  { href: "/bracket", label: "নকআউট" },
  { href: "/history", label: "ইতিহাস" },
];

export function Nav() {
  const pathname = usePathname();
  const { t } = useTournament();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link href="/" className="shrink-0 text-base font-bold">
          <span className="text-volt">●</span> রামকানাই<span className="hidden sm:inline"> টুর্নামেন্ট</span>
        </Link>
        <nav className="-mx-1 flex flex-1 items-center gap-1 overflow-x-auto">
          {LINKS.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-sm transition ${
                  active ? "bg-white/10 text-fg" : "text-muted hover:text-fg"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        {t.live && (
          <Link
            href={`/match/${t.live.def.id}`}
            className="pulse shrink-0 rounded-full bg-volt px-3 py-1 text-xs font-bold text-bg"
          >
            লাইভ
          </Link>
        )}
      </div>
    </header>
  );
}
