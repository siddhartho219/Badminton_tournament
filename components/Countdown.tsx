"use client";

import { bn, parts } from "@/lib/format";
import { useNow } from "@/lib/useNow";

export function Countdown({ to }: { to: number }) {
  const now = useNow();
  if (now === null) return <div className="h-[4.5rem]" />;
  if (now >= to) return <p className="text-lg font-semibold text-volt">শুরুর সময় হয়ে গেছে</p>;
  const p = parts(to - now);
  const cells: [number, string][] = [
    [p.d, "দিন"],
    [p.h, "ঘণ্টা"],
    [p.m, "মিনিট"],
    [p.s, "সেকেন্ড"],
  ];
  return (
    <div className="flex gap-3" aria-label="শুরুর কাউন্টডাউন">
      {cells.map(([n, label]) => (
        <div key={label} className="min-w-[4.2rem] rounded-xl bg-surface-2 px-3 py-2 text-center">
          <div className="text-3xl font-bold leading-none">{bn(String(n).padStart(2, "0"))}</div>
          <div className="mt-1 text-xs text-muted">{label}</div>
        </div>
      ))}
    </div>
  );
}
