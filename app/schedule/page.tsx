"use client";

import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { Badge, PageHeader, Section } from "@/components/ui";
import { DAYS } from "@/lib/config";
import { bn, dateBn } from "@/lib/format";
import { useTournament } from "@/lib/store";

export default function SchedulePage() {
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="সূচি"
        title="ম্যাচ সূচি"
        description="প্রতি ম্যাচ ৩০ মিনিট · দিনে ৪টি · প্রতিটি জুটি দিনে একটি করে খেলে।"
      />

      {DAYS.map((d) => {
        const matches = t.views.filter((v) => v.def.day === d.date);
        const done = matches.filter((v) => v.status === "done").length;
        return (
          <Section
            key={d.date}
            accent={d.accent}
            rule
            title={
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span>{d.bn}</span>
                <span className="text-base font-normal text-muted">{dateBn(d.date)}</span>
              </span>
            }
            meta={
              <Badge variant="status" status={done === matches.length ? "done" : "scheduled"}>
                {bn(done)}/{bn(matches.length)} শেষ
              </Badge>
            }
          >
            <div className="space-y-2">
              {matches.map((v, i) => (
                <Reveal key={v.def.id} delay={i * 0.05}>
                  <MatchRow v={v} />
                </Reveal>
              ))}
            </div>
          </Section>
        );
      })}
    </div>
  );
}
