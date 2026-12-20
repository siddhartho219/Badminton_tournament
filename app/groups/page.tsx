"use client";

import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, PageHeader, Section } from "@/components/ui";
import { bn } from "@/lib/format";
import { TEAM_BY_ID } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import type { GroupId } from "@/lib/types";

export default function GroupsPage() {
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;

  return (
    <div className="space-y-14">
      <PageHeader
        eyebrow="গ্রুপ পর্ব"
        title="গ্রুপ টেবিল"
        description="প্রতি গ্রুপের সেরা ২ দল সেমিফাইনালে যাবে।"
      />

      {(["A", "B"] as GroupId[]).map((g) => {
        const rows = t.standings[g];
        const matches = t.views.filter((v) => v.def.group === g);
        const anyTie = rows.some((r) => r.tiedWithNext);
        return (
          <Section
            key={g}
            title={`গ্রুপ ${g}`}
            rule
            meta={
              t.groupDone[g] ? (
                <Badge variant="status" status="done">
                  গ্রুপ শেষ
                </Badge>
              ) : undefined
            }
          >
            <Reveal>
              <Card padding="none" className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="text-xs text-muted">
                      <tr className="border-b border-line">
                        <th className="px-4 py-3">#</th>
                        <th className="px-2 py-3">জুটি</th>
                        <th className="px-2 py-3 text-center">খেলা</th>
                        <th className="px-2 py-3 text-center">জয়</th>
                        <th className="px-2 py-3 text-center">হার</th>
                        <th className="px-4 py-3 text-center">ব্যবধান</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr
                          key={r.teamId}
                          className={`border-b border-line last:border-0 ${i < 2 ? "bg-volt-soft" : ""}`}
                        >
                          <td className={`px-4 py-3 font-bold ${i < 2 ? "text-volt" : "text-muted"}`}>{bn(i + 1)}</td>
                          <td className="px-2 py-3 font-semibold">
                            <span className="inline-flex flex-wrap items-center gap-2">
                              <span>{TEAM_BY_ID[r.teamId].bn}</span>
                              {r.tiedWithNext && t.groupDone[g] && (
                                <Badge variant="status" status="tie">
                                  টাই
                                </Badge>
                              )}
                            </span>
                          </td>
                          <td className="px-2 py-3 text-center">{bn(r.played)}</td>
                          <td className="px-2 py-3 text-center">{bn(r.won)}</td>
                          <td className="px-2 py-3 text-center">{bn(r.lost)}</td>
                          <td className="px-4 py-3 text-center">
                            {r.pd > 0 ? `+${bn(r.pd)}` : r.pd < 0 ? `−${bn(-r.pd)}` : bn(0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
              {anyTie && t.groupDone[g] && (
                <p className="mt-2 text-sm text-ember">সব নিয়মেও সমান: প্লে-অফ লাগবে। অর্গানাইজার ফল জানালে সেমিফাইনালের জুটি ঠিক হবে।</p>
              )}
              <p className="mt-2 text-xs text-muted">ব্যবধান = পাওয়া পয়েন্ট − খাওয়া পয়েন্ট। সবুজ সারি = সেমিফাইনালের জায়গা।</p>
            </Reveal>

            <div className="mt-6 space-y-2">
              {matches.map((v) => (
                <MatchRow key={v.def.id} v={v} />
              ))}
            </div>
          </Section>
        );
      })}
    </div>
  );
}
