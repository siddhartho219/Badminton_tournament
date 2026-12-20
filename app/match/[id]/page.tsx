"use client";

import { notFound, useParams } from "next/navigation";
import { Countdown } from "@/components/Countdown";
import { Scoreboard } from "@/components/Scoreboard";
import { Badge, Card, PageHeader } from "@/components/ui";
import { bn, dateBn, dayInfo, timeBn } from "@/lib/format";
import { useTournament } from "@/lib/store";

const STAGE = { group: "গ্রুপ পর্ব", sf: "সেমিফাইনাল", final: "ফাইনাল" } as const;

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;
  const v = t.byId[id];
  if (!v) notFound();
  const day = dayInfo(v.def.day);

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/schedule"
        backLabel="← সূচিতে ফিরুন"
        eyebrow={
          <span>
            ম্যাচ {bn(v.def.no)} · {STAGE[v.def.stage]}
            {v.def.group ? ` · গ্রুপ ${v.def.group}` : ""}
          </span>
        }
        description={`${day?.bn}, ${dateBn(v.def.day)} · ${timeBn(v.startsAt)}`}
        actions={
          <Badge variant="day" accent={day?.accent}>
            {day?.bn}
          </Badge>
        }
      />

      <Card padding="lg">
        <Scoreboard v={v} />
        <div className="mt-6 flex justify-center">
          {v.status === "scheduled" && <Countdown to={v.startsAt} />}
          {v.status === "live" && (
            <Badge variant="status" status="live" pulse className="px-4 py-1 text-sm">
              লাইভ
            </Badge>
          )}
          {v.status === "done" && <span className="text-muted">ম্যাচ শেষ</span>}
        </div>
      </Card>
    </div>
  );
}
