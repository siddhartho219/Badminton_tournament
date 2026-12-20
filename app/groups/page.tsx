"use client";

import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { bn } from "@/lib/format";
import { TEAM_BY_ID } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import type { GroupId } from "@/lib/types";

export default function GroupsPage() {
  const { t, ready } = useTournament();
  if (!ready) return <p className="text-muted">লোড হচ্ছে…</p>;

  return (
    <div className="space-y-14">
      <header>
        <p className="eyebrow text-volt">গ্রুপ পর্ব</p>
        <h1 className="text-4xl font-extrabold">গ্রুপ টেবিল</h1>
        <p className="mt-2 text-muted">প্রতি গ্রুপের সেরা ২ দল সেমিফাইনালে যাবে।</p>
      </header>

      {(["A", "B"] as GroupId[]).map((g) => {
        const rows = t.standings[g];
        const matches = t.views.filter((v) => v.def.group === g);
        const anyTie = rows.some((r) => r.tiedWithNext);
        return (
          <section key={g}>
            <Reveal>
              <div className="mb-3 flex items-center gap-3">
                <h2 className="text-3xl font-extrabold">গ্রুপ {g}</h2>
                {t.groupDone[g] && <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs">গ্রুপ শেষ</span>}
              </div>
              <div className="overflow-hidden rounded-3xl border border-line bg-surface">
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
                        className={`border-b border-line last:border-0 ${i < 2 ? "bg-volt/[0.06]" : ""}`}
                      >
                        <td className={`px-4 py-3 font-bold ${i < 2 ? "text-volt" : "text-muted"}`}>{bn(i + 1)}</td>
                        <td className="px-2 py-3 font-semibold">
                          {TEAM_BY_ID[r.teamId].bn}
                          {r.tiedWithNext && t.groupDone[g] && (
                            <span className="ml-2 rounded bg-ember px-1.5 py-0.5 text-[0.65rem] font-bold text-bg">টাই</span>
                          )}
                        </td>
                        <td className="px-2 py-3 text-center">{bn(r.played)}</td>
                        <td className="px-2 py-3 text-center">{bn(r.won)}</td>
                        <td className="px-2 py-3 text-center">{bn(r.lost)}</td>
                        <td className="px-4 py-3 text-center">{r.pd > 0 ? `+${bn(r.pd)}` : r.pd < 0 ? `−${bn(-r.pd)}` : bn(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
          </section>
        );
      })}
    </div>
  );
}
