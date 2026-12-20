"use client";

import { Reveal } from "@/components/Reveal";
import { Badge, Card, PageHeader } from "@/components/ui";
import { SEASON } from "@/lib/config";
import { useTournament } from "@/lib/store";

export default function HistoryPage() {
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="ইতিহাস"
        title="প্রতি বছরের চ্যাম্পিয়ন"
        description="এই বছরের টুর্নামেন্ট শেষ হলে এখানে জমা থাকবে, আর প্রতি বছর নতুন একটি সারি যোগ হবে।"
      />

      <Reveal>
        <div className="relative space-y-4 border-l border-line pl-6">
          <Card padding="md" className="relative rounded-2xl">
            <span aria-hidden className="absolute -left-[1.95rem] top-6 size-3 rounded-full bg-volt" />
            <div className="flex items-center justify-between gap-3">
              <p className="num text-4xl text-volt">{SEASON}</p>
              <Badge variant="status" status={t.champion ? "done" : "scheduled"}>
                {t.champion ? "শেষ" : "চলমান"}
              </Badge>
            </div>
            {t.champion ? (
              <>
                <p className="mt-3 text-2xl font-bold">{t.champion.bn}</p>
                {t.runnerUp && <p className="text-sm text-muted">রানার্স-আপ: {t.runnerUp.bn}</p>}
              </>
            ) : (
              <p className="mt-3 text-muted">চ্যাম্পিয়ন এখনো ঠিক হয়নি।</p>
            )}
          </Card>
          <Card variant="dashed" padding="md" className="rounded-2xl text-muted">
            পরের বছর…
          </Card>
        </div>
      </Reveal>
    </div>
  );
}
