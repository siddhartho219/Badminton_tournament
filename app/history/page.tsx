"use client";

import { Reveal } from "@/components/Reveal";
import { SEASON } from "@/lib/config";
import { useTournament } from "@/lib/store";

export default function HistoryPage() {
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;

  return (
    <div className="space-y-10">
      <header>
        <p className="eyebrow text-volt">ইতিহাস</p>
        <h1 className="text-4xl font-extrabold">প্রতি বছরের চ্যাম্পিয়ন</h1>
        <p className="mt-2 text-muted">এই বছরের টুর্নামেন্ট শেষ হলে এখানে জমা থাকবে, আর প্রতি বছর নতুন একটি সারি যোগ হবে।</p>
      </header>

      <Reveal>
        <div className="relative space-y-4 border-l border-line pl-6">
          <div className="relative rounded-2xl border border-line bg-surface p-5">
            <span className="absolute -left-[1.95rem] top-6 size-3 rounded-full bg-volt" />
            <div className="flex items-baseline justify-between">
              <p className="num text-4xl text-volt">{SEASON}</p>
              <p className="text-xs text-muted">{t.champion ? "শেষ" : "চলমান"}</p>
            </div>
            {t.champion ? (
              <>
                <p className="mt-2 text-2xl font-bold">{t.champion.bn}</p>
                {t.runnerUp && <p className="text-sm text-muted">রানার্স-আপ: {t.runnerUp.bn}</p>}
              </>
            ) : (
              <p className="mt-2 text-muted">চ্যাম্পিয়ন এখনো ঠিক হয়নি।</p>
            )}
          </div>
          <div className="rounded-2xl border border-dashed border-line p-5 text-muted">পরের বছর…</div>
        </div>
      </Reveal>
    </div>
  );
}
