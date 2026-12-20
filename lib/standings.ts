export interface Result {
  a: string;
  b: string;
  scoreA: number;
  scoreB: number;
}

export interface Row {
  teamId: string;
  played: number;
  won: number;
  lost: number;
  pf: number; // points for
  pa: number; // points against
  pd: number; // point difference
  /** Still level with the next row after ALL tiebreakers: needs a play-off. */
  tiedWithNext: boolean;
}

/** +1 if x beat y in their direct match, -1 if y beat x, 0 if they have not played. */
function headToHead(x: string, y: string, results: Result[]): number {
  const r = results.find((m) => (m.a === x && m.b === y) || (m.a === y && m.b === x));
  if (!r) return 0;
  const xScore = r.a === x ? r.scoreA : r.scoreB;
  const yScore = r.a === x ? r.scoreB : r.scoreA;
  return xScore > yScore ? 1 : xScore < yScore ? -1 : 0;
}

/**
 * Agreed tiebreak order:
 *  1. match wins
 *  2. head-to-head (only for a 2-way tie)
 *  3. point difference
 *  4. points scored
 *  5. still level -> play-off (flagged with tiedWithNext)
 */
export function computeStandings(teamIds: string[], results: Result[]): Row[] {
  const rows = new Map<string, Row>(
    teamIds.map((id) => [id, { teamId: id, played: 0, won: 0, lost: 0, pf: 0, pa: 0, pd: 0, tiedWithNext: false }]),
  );

  for (const r of results) {
    const ra = rows.get(r.a);
    const rb = rows.get(r.b);
    if (!ra || !rb) continue;
    ra.played++;
    rb.played++;
    ra.pf += r.scoreA;
    ra.pa += r.scoreB;
    rb.pf += r.scoreB;
    rb.pa += r.scoreA;
    if (r.scoreA > r.scoreB) {
      ra.won++;
      rb.lost++;
    } else if (r.scoreB > r.scoreA) {
      rb.won++;
      ra.lost++;
    }
  }
  for (const row of rows.values()) row.pd = row.pf - row.pa;

  const byWins = [...rows.values()].sort((x, y) => y.won - x.won);
  const out: Row[] = [];

  for (let i = 0; i < byWins.length; ) {
    let j = i;
    while (j < byWins.length && byWins[j].won === byWins[i].won) j++;
    const group = byWins.slice(i, j);

    const cmp = (x: Row, y: Row): number => {
      if (group.length === 2) {
        const h = headToHead(x.teamId, y.teamId, results);
        if (h !== 0) return -h;
      }
      if (y.pd !== x.pd) return y.pd - x.pd;
      return y.pf - x.pf;
    };

    group.sort(cmp);
    for (let k = 0; k < group.length - 1; k++) {
      group[k].tiedWithNext = cmp(group[k], group[k + 1]) === 0;
    }
    out.push(...group);
    i = j;
  }
  return out;
}
