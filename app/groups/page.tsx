"use client";

import { motion } from "motion/react";
import { MatchRow } from "@/components/MatchRow";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, PageHeader, Section } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { teamForm } from "@/lib/schedule-helpers";
import { TEAM_BY_ID } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import type { GroupId } from "@/lib/types";

function FormStrip({
  results,
  winChar,
  lossChar,
  winWord,
  lossWord,
}: {
  results: readonly ("W" | "L")[];
  winChar: string;
  lossChar: string;
  winWord: string;
  lossWord: string;
}) {
  if (results.length === 0) {
    return <span className="text-xs text-muted">—</span>;
  }
  return (
    <span
      className="inline-flex items-center justify-center gap-0.5 sm:gap-1"
      aria-label={results.map((r) => (r === "W" ? winWord : lossWord)).join(", ")}
    >
      {results.map((r, idx) => (
        <span
          key={idx}
          title={r === "W" ? winWord : lossWord}
          className={`inline-flex size-4 items-center justify-center rounded text-[10px] font-bold leading-[1.15] sm:size-5 sm:rounded-md sm:text-[11px] ${
            r === "W" ? "bg-volt text-bg" : "border border-ember-line bg-ember-soft text-ember"
          }`}
        >
          {r === "W" ? winChar : lossChar}
        </span>
      ))}
    </span>
  );
}

export default function GroupsPage() {
  const { t, ready } = useTournament();
  const { tr, lang, digits } = useI18n();
  const cols = tr.groups.cols;

  return (
    <div className="space-y-12 sm:space-y-14">
      <PageHeader
        eyebrow={tr.groups.eyebrow}
        title={tr.groups.title}
        description={tr.groups.desc}
      />

      {!ready ? (
        <div className="min-h-[65vh]">
          <p className="text-muted">{tr.hero.loading}</p>
        </div>
      ) : (
        (["A", "B"] as GroupId[]).map((g) => {
          const rows = t.standings[g];
          const matches = t.views.filter((v) => v.def.group === g);
          const anyTie = rows.some((r) => r.tiedWithNext);
          return (
            <Section
              key={g}
              title={tr.groups.groupTitle(g)}
              rule
              meta={
                t.groupDone[g] ? (
                  <Badge variant="status" status="done">
                    {tr.status.groupDone}
                  </Badge>
                ) : undefined
              }
            >
              <Reveal>
                <Card padding="none" className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[12px] leading-[1.25] sm:text-base">
                      <caption className="sr-only">{tr.groups.caption(g)}</caption>
                      <thead className="text-[11px] text-muted sm:text-xs">
                        <tr className="border-b border-line">
                          <th scope="col" className="py-2.5 pl-2 pr-1 sm:px-4 sm:py-3">
                            {cols.rank}
                          </th>
                          <th scope="col" className="px-1.5 py-2.5 sm:px-2 sm:py-3">
                            {cols.pair}
                          </th>
                          <th scope="col" className="px-0.5 py-2.5 text-center sm:px-2 sm:py-3">
                            <span className="sm:hidden" title={cols.playedFull}>{cols.playedShort}</span>
                            <span className="hidden sm:inline">{cols.playedFull}</span>
                          </th>
                          <th scope="col" className="px-0.5 py-2.5 text-center sm:px-2 sm:py-3">
                            <span className="sm:hidden" title={cols.wonFull}>{cols.wonShort}</span>
                            <span className="hidden sm:inline">{cols.wonFull}</span>
                          </th>
                          <th scope="col" className="px-0.5 py-2.5 text-center sm:px-2 sm:py-3">
                            <span className="sm:hidden" title={cols.lostFull}>{cols.lostShort}</span>
                            <span className="hidden sm:inline">{cols.lostFull}</span>
                          </th>
                          <th scope="col" className="px-1 py-2.5 text-center sm:px-2 sm:py-3">
                            <span className="sm:hidden" title={cols.pdFull}>{cols.pdShort}</span>
                            <span className="hidden sm:inline">{cols.pdFull}</span>
                          </th>
                          <th scope="col" className="px-1 py-2.5 text-center sm:px-2 sm:py-3">
                            <span className="sm:hidden" title={cols.ptsFull}>{cols.ptsShort}</span>
                            <span className="hidden sm:inline">{cols.ptsFull}</span>
                          </th>
                          <th scope="col" className="whitespace-nowrap py-2.5 pl-1 pr-2 text-center sm:px-4 sm:py-3">
                            {cols.form}
                          </th>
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
                          const team = TEAM_BY_ID[r.teamId];
                          return (
                            <motion.tr
                              key={r.teamId}
                              layout="position"
                              transition={{ type: "spring", stiffness: 360, damping: 32 }}
                              data-qualify-line={isQualifyLine ? "true" : undefined}
                              className={`${rowBorder} ${i < 2 ? "bg-volt-soft" : ""}`}
                            >
                              <td className={`py-2.5 pl-2 pr-1 font-bold tabular-nums sm:px-4 sm:py-3 ${i < 2 ? "text-volt" : "text-muted"}`}>
                                {digits(i + 1)}
                              </td>
                              <td className="px-1.5 py-2.5 font-semibold sm:whitespace-nowrap sm:px-2 sm:py-3">
                                <span className="inline-flex flex-wrap items-center gap-1">
                                  <span>{lang === "en" ? team.en : team.bn}</span>
                                  {r.tiedWithNext && t.groupDone[g] && (
                                    <Badge variant="status" status="tie">
                                      {tr.status.tie}
                                    </Badge>
                                  )}
                                </span>
                              </td>
                              <td className="px-0.5 py-2.5 text-center tabular-nums sm:px-2 sm:py-3">
                                {digits(r.played)}
                              </td>
                              <td className="px-0.5 py-2.5 text-center tabular-nums sm:px-2 sm:py-3">
                                {digits(r.won)}
                              </td>
                              <td className="px-0.5 py-2.5 text-center tabular-nums sm:px-2 sm:py-3">
                                {digits(r.lost)}
                              </td>
                              <td className="px-1 py-2.5 text-center tabular-nums sm:px-2 sm:py-3">
                                {r.pd > 0 ? `+${digits(r.pd)}` : r.pd < 0 ? `−${digits(-r.pd)}` : digits(0)}
                              </td>
                              <td
                                className={`px-1 py-2.5 text-center font-extrabold tabular-nums sm:px-2 sm:py-3 ${
                                  r.points > 0 ? "text-volt" : r.points < 0 ? "text-ember" : "text-muted"
                                }`}
                              >
                                {r.points > 0 ? `+${digits(r.points)}` : r.points < 0 ? `−${digits(-r.points)}` : digits(0)}
                              </td>
                              <td className="py-2.5 pl-1 pr-2 text-center sm:px-4 sm:py-3">
                                <FormStrip
                                  results={teamForm(r.teamId, matches)}
                                  winChar={tr.groups.winChar}
                                  lossChar={tr.groups.lossChar}
                                  winWord={tr.groups.winWord}
                                  lossWord={tr.groups.lossWord}
                                />
                              </td>
                            </motion.tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
                {anyTie && t.groupDone[g] && (
                  <p className="mt-2 text-sm text-ember">{tr.groups.tieNote}</p>
                )}
                <p className="mt-2 text-xs leading-[1.55] text-muted">{tr.groups.legend}</p>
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
