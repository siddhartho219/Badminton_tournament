"use client";

import { Stat } from "@/components/ui";
import { bn, parts } from "@/lib/format";
import { useNow } from "@/lib/useNow";

export function Countdown({ to }: { to: number }) {
  const now = useNow();
  if (now === null) return <div className="h-[4.75rem]" />;
  if (now >= to) return <p className="text-lg font-semibold text-volt">শুরুর সময় হয়ে গেছে</p>;
  const p = parts(to - now);
  const cells: [number, string][] = [
    [p.d, "দিন"],
    [p.h, "ঘণ্টা"],
    [p.m, "মিনিট"],
    [p.s, "সেকেন্ড"],
  ];
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="শুরুর কাউন্টডাউন">
      {cells.map(([n, label]) => (
        <div
          key={label}
          className="min-w-[4.1rem] rounded-2xl border border-line bg-surface-2 px-3 py-2.5 sm:min-w-[4.6rem]"
        >
          <Stat value={bn(String(n).padStart(2, "0"))} label={label} />
        </div>
      ))}
    </div>
  );
}
