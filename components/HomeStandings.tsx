"use client";

import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, Section } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { TEAM_BY_ID } from "@/lib/seed";
import { useTournament } from "@/lib/store";
import type { GroupId } from "@/lib/types";

/**
 * Compact side-by-side Group A & Group B standings tables for the Home (/) page.
 * Reads derived `points` (+1 win / -1 loss) directly from useTournament() -> lib/standings.ts.
 */
export function HomeStandings() {
  const { t, ready } = useTournament();
  const { tr, lang, digits } = useI18n();
  const cols = tr.groups.cols;

  const fmtSigned = (n: number) =>
    n > 0 ? `+${digits(n)}` : n < 0 ? `−${digits(-n)}` : digits(0);

  if (!ready) return null;

  return (
    <Section
      id="standings"
      className="scroll-mt-24"
      title={tr.groups.homeTitle}
      rule
      meta={
        <Link
          href="/groups"
          className="inline-flex min-h-[36px] items-center text-xs font-semibold text-volt transition hover:brightness-110 sm:text-sm"
        >
          {tr.groups.fullTable}
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(["A", "B"] as GroupId[]).map((g, gIdx) => {
          const rows = t.standings[g];
          return (
            <Reveal key={g} delay={gIdx * 0.06}>
              <Card
                padding="none"
                className="card-specular overflow-hidden border-hairline bg-surface/70 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5 sm:px-4">
                  <h3 className="text-sm font-extrabold text-fg sm:text-base">
                    {tr.groups.groupTitle(g)}
                  </h3>
                  {t.groupDone[g] && (
                    <Badge variant="status" status="done">
                      {tr.status.groupDone}
                    </Badge>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px] leading-[1.3] sm:text-sm">
                    <caption className="sr-only">{tr.groups.caption(g)}</caption>
                    <thead className="text-[11px] text-muted">
                      <tr className="border-b border-line">
                        <th scope="col" className="py-2 pl-3 pr-1 sm:pl-4">
                          {cols.rank}
                        </th>
                        <th scope="col" className="px-1.5 py-2">
                          {cols.pair}
                        </th>
                        <th scope="col" className="px-1 py-2 text-center" title={cols.playedFull}>
                          {cols.playedShort}
                        </th>
                        <th scope="col" className="px-1 py-2 text-center" title={cols.wonFull}>
                          {cols.wonShort}
                        </th>
                        <th scope="col" className="px-1 py-2 text-center" title={cols.lostFull}>
                          {cols.lostShort}
                        </th>
                        <th scope="col" className="px-1 py-2 text-center" title={cols.pdFull}>
                          {cols.pdShort}
                        </th>
                        <th scope="col" className="py-2 pl-1 pr-3 text-right sm:pr-4" title={cols.ptsFull}>
                          {cols.ptsShort}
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
                        const ptsTone =
                          r.points > 0
                            ? "text-volt"
                            : r.points < 0
                              ? "text-ember"
                              : "text-muted";

                        return (
                          <tr
                            key={r.teamId}
                            className={`${rowBorder} ${i < 2 ? "bg-volt-soft" : ""}`}
                          >
                            <td
                              className={`py-2.5 pl-3 pr-1 font-bold tabular-nums sm:pl-4 ${
                                i < 2 ? "text-volt" : "text-muted"
                              }`}
                            >
                              {digits(i + 1)}
                            </td>
                            <td className="px-1.5 py-2.5 font-semibold text-fg">
                              <span className="inline-flex flex-wrap items-center gap-1">
                                <span>{lang === "en" ? team.en : team.bn}</span>
                                {r.tiedWithNext && t.groupDone[g] && (
                                  <Badge variant="status" status="tie">
                                    {tr.status.tie}
                                  </Badge>
                                )}
                              </span>
                            </td>
                            <td className="px-1 py-2.5 text-center tabular-nums text-muted">
                              {digits(r.played)}
                            </td>
                            <td className="px-1 py-2.5 text-center tabular-nums">
                              {digits(r.won)}
                            </td>
                            <td className="px-1 py-2.5 text-center tabular-nums text-muted">
                              {digits(r.lost)}
                            </td>
                            <td className="px-1 py-2.5 text-center tabular-nums">
                              {fmtSigned(r.pd)}
                            </td>
                            <td
                              className={`py-2.5 pl-1 pr-3 text-right font-extrabold tabular-nums sm:pr-4 ${ptsTone}`}
                            >
                              {fmtSigned(r.points)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </Reveal>
          );
        })}
      </div>
      <p className="text-xs leading-[1.55] text-muted">{tr.groups.homeLegend}</p>
    </Section>
  );
}
