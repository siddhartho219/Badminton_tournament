"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui";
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
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-1.5 sm:gap-5 sm:px-4 sm:py-2">
        <Link href="/" className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-sm font-bold sm:gap-2 sm:text-base">
          <span aria-hidden className="inline-block size-2 rounded-full bg-volt" />
          <span>
            রামকানাই<span className="hidden sm:inline"> টুর্নামেন্ট</span>
          </span>
        </Link>
        <nav aria-label="মূল মেনু" className="flex flex-1 items-center gap-0.5 overflow-x-auto sm:gap-1">
          {LINKS.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full text-[13px] transition sm:px-3 sm:text-sm ${
                  t.live ? "px-1.5" : "px-2"
                } ${active ? "bg-white/10 font-semibold text-fg" : "text-muted hover:text-fg"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        {t.live && (
          <Link
            href={`/match/${t.live.def.id}`}
            aria-label="লাইভ ম্যাচ দেখুন"
            className="inline-flex min-h-[44px] shrink-0 items-center"
          >
            <Badge variant="status" status="live" pulse className="px-2 py-1 sm:px-3">
              লাইভ
            </Badge>
          </Link>
        )}
      </div>
    </header>
  );
}
