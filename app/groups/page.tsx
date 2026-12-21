"use client";

import { motion } from "motion/react";
import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, PageHeader, Section } from "@/components/ui";
import { bn } from "@/lib/format";
import { teamForm } from "@/lib/schedule-helpers";
import { TEAM_BY_ID } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import type { GroupId } from "@/lib/types";

function FormStrip({ results }: { results: readonly ("W" | "L")[] }) {
  if (results.length === 0) {
    return <span className="text-xs text-muted">—</span>;
  }
  return (
    <span className="inline-flex items-center justify-center gap-1" aria-label={results.map((r) => (r === "W" ? "জয়" : "হার")).join(", ")}>
      {results.map((r, idx) => (
        <span
          key={idx}
          title={r === "W" ? "জয়" : "হার"}
          className={`inline-flex size-5 items-center justify-center rounded-md text-[11px] font-bold leading-none ${
            r === "W" ? "bg-volt text-bg" : "border border-ember-line bg-ember-soft text-ember"
          }`}
        >
          {r === "W" ? "জ" : "হা"}
        </span>
      ))}
    </span>
  );
}

export default function GroupsPage() {
  const { t, ready } = useTournament();

  return (
    <div className="space-y-14">
      <PageHeader
        eyebrow="গ্রুপ পর্ব"
        title="গ্রুপ টেবিল"
        description="প্রতি গ্রুপের সেরা ২ দল সেমিফাইনালে যাবে।"
      />

      {!ready ? (
        <div className="min-h-[65vh]">
          <p className="text-muted">লোড হচ্ছে…</p>
        </div>
      ) : (
        (["A", "B"] as GroupId[]).map((g) => {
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
                  <table className="w-full text-left text-sm sm:text-base">
                    <caption className="sr-only">গ্রুপ {g} পয়েন্ট টেবিল</caption>
                    <thead className="text-xs text-muted">
                      <tr className="border-b border-line">
                        <th scope="col" className="px-2.5 py-3 sm:px-4">#</th>
                        <th scope="col" className="px-2 py-3">জুটি</th>
                        <th scope="col" className="px-1.5 py-3 text-center sm:px-2">খেলা</th>
                        <th scope="col" className="px-1.5 py-3 text-center sm:px-2">জয়</th>
                        <th scope="col" className="px-1.5 py-3 text-center sm:px-2">হার</th>
                        <th scope="col" className="px-2 py-3 text-center sm:px-3">ব্যবধান</th>
                        <th scope="col" className="px-2.5 py-3 text-center sm:px-4">ফর্ম</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => {
                        const isQualifyLine = i === 1;
                        const rowBorder =
                          i === rows.length - 1
                            ? ""
                            : isQualifyLine
                              ? "border-b-2 border-volt-line"
                              : "border-b border-line";
                        return (
                          <motion.tr
                            key={r.teamId}
                            layout="position"
                            transition={{ type: "spring", stiffness: 360, damping: 32 }}
                            data-qualify-line={isQualifyLine ? "true" : undefined}
                            className={`${rowBorder} ${i < 2 ? "bg-volt-soft" : ""}`}
                          >
                            <td className={`px-2.5 py-3 font-bold sm:px-4 ${i < 2 ? "text-volt" : "text-muted"}`}>
                              {bn(i + 1)}
                            </td>
                            <td className="whitespace-nowrap px-2 py-3 font-semibold">
                              <span className="inline-flex flex-wrap items-center gap-1.5">
                                <span>{TEAM_BY_ID[r.teamId].bn}</span>
                                {r.tiedWithNext && t.groupDone[g] && (
                                  <Badge variant="status" status="tie">
                                    টাই
                                  </Badge>
                                )}
                              </span>
                            </td>
                            <td className="px-1.5 py-3 text-center sm:px-2">{bn(r.played)}</td>
                            <td className="px-1.5 py-3 text-center sm:px-2">{bn(r.won)}</td>
                            <td className="px-1.5 py-3 text-center sm:px-2">{bn(r.lost)}</td>
                            <td className="px-2 py-3 text-center sm:px-3">
                              {r.pd > 0 ? `+${bn(r.pd)}` : r.pd < 0 ? `−${bn(-r.pd)}` : bn(0)}
                            </td>
                            <td className="px-2.5 py-3 text-center sm:px-4">
                              <FormStrip results={teamForm(r.teamId, matches)} />
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
              {anyTie && t.groupDone[g] && (
                <p className="mt-2 text-sm text-ember">সব নিয়মেও সমান: প্লে-অফ লাগবে। অর্গানাইজার ফল জানালে সেমিফাইনালের জুটি ঠিক হবে।</p>
              )}
              <p className="mt-2 text-xs text-muted">
                ব্যবধান = পাওয়া পয়েন্ট − খাওয়া পয়েন্ট। সবুজ রেখার উপরের ২ দল সেমিফাইনালে। ফর্ম: জ = জয়, হা = হার।
              </p>
            </Reveal>

            <div className="mt-6 space-y-2">
              {matches.map((v) => (
                <MatchRow key={v.def.id} v={v} />
              ))}
            </div>
          </Section>
        );
      })
      )}
    </div>
  );
}
