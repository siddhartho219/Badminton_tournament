# Progress: P4 — Bracket + History (`feat/bracket-history`)

## What changed

- **Multi-season data structure (`lib/seasons.ts` + `lib/seasons.test.ts`)**:
  - Defined `SeasonSummary` matching the `seasons/{year}` storage layout (`year`, `path`, `status`, `champion`, `runnerUp`, `matchesPlayed`, `totalMatches`).
  - Added `UPCOMING_SEASONS = ["2027", "2028"]` and pure `buildSeasonTimeline()` helper.
  - Only `2026` uses live derived data; future years are empty `"coming"` slots (zero fake champions).
  - Added 3 unit tests in `lib/seasons.test.ts`.
  - Did **not** modify the DB layer (`lib/store.tsx`, `lib/firebase.ts`, `firestore.rules`).
- **Bracket page (`app/bracket/page.tsx`)**:
  - Added draw-in SVG connectors (`pathLength`) for both `SfConnector` (SF1 & SF2 → Final) and `FinalConnector` (Final → Champion), with subtle muted base tracks that highlight in bright `var(--color-volt)` along completed winner paths (`data-winner-path`).
  - Added mobile vertical connectors between stages on `< md` viewports.
  - Added subtle winner row highlighting (volt tint + dot marker + volt score + `border-volt-line` card outline).
  - Added a champion reveal moment (`data-champion-reveal="true"`, `scale`/`opacity` entrance, static when `prefers-reduced-motion: reduce`) with an inline SVG trophy icon when the final is finished.
- **History page (`app/history/page.tsx`)**:
  - Replaced the vertical list with a horizontal `scroll-snap` season timeline (`snap-x snap-mandatory`, continuous node rail).
  - Shows real `2026` data (`seasons/2026`, progress count, champion/runner-up when decided) and empty dashed `2027`/`2028` `"আসছে"` slots.
  - Added desktop `←` / `→` scroll buttons (`>= 44px` tap targets) and a mobile scroll hint (`ডানে স্ক্রল করে পরের বছর দেখুন →`).
- **Screenshots (`docs/screenshots/`)**:
  - Updated `bracket-{390x844,1280x800}.png` and `history-{390x844,1280x800}.png`.

## Verification steps & results

1. `npm run lint` — **exit 0**
2. `npm run typecheck` — **exit 0**
3. `npm test` — **exit 0** (5 test files passed, **37 tests passed**, including 3 new tests in `lib/seasons.test.ts`)
4. `npm run build` — **exit 0** (Next.js 16.5.3 Turbopack, 9/9 static pages)
5. `npm run screenshots` (local-mode in-memory build without modifying `.env.local`) — **exit 0** (16/16 captured, zero console/page errors, zero loading stalls, zero horizontal overflow; reduced-motion check passed: `h1 visible: true`, `focus outline: 2px solid`).
6. Dedicated Playwright behavioral check (`1280x800`) with a completed tournament seeded in temporary browser `localStorage`:
   - `/bracket`: `winnerPaths: ["sf1", "sf2", "final"]`, `championVisible: true`, `championText: "চ্যাম্পিয়ন ২০২৬ বিমল–অনিক রানার্স-আপ: অনুজ–জয়"`.
   - `/history`: `seasons: ["2026", "2027", "2028"]`, `2026` showed `শেষ`, real champion/runner-up, `১৫/১৫ ম্যাচ শেষ`, `seasons/2026`; `2027` remained an empty `আসছে` slot.
7. Visually inspected `bracket-390x844.png`, `bracket-1280x800.png`, `history-390x844.png`, `history-1280x800.png`, and the champion-state capture: Bengali conjuncts render intact, connectors align cleanly, winner paths light up in volt, and `2027` peeks neatly on mobile to signal horizontal scrolling.

## Screenshots taken

Updated under `docs/screenshots/`: `bracket-390x844.png`, `bracket-1280x800.png`, `history-390x844.png`, `history-1280x800.png`. (Countdown-only tick diffs in `home-*.png` and `match-M01-*.png` were restored.)

## Known issues

- Same workspace note as P1–P3: `.env.local` points to a Firebase project whose `(default)` Firestore database does not exist yet, so local screenshot capture ignored `.env.local` in memory only (file untouched).
- Untracked `firestore.rules.generated` remains untouched in the working tree.

## Decisions made

- Used a small inline SVG trophy icon instead of emoji (per `ramkanai-ui-motion`).
- Kept the DB layer completely untouched as required; `lib/seasons.ts` defines the multi-season summary structure ready for future `seasons/{year}` archive reads.
- Cut branch `feat/bracket-history` from `feat/schedule-groups` as requested.

## Branch & push verification

- **Branch**: `feat/bracket-history` (cut from `feat/schedule-groups`)
- **Commit hash (P4 changes)**: `dff43b3d619adcaba25b6a90ed7aaa80aa8d07e3` (`dff43b3`)
- **Push check**: `git push -u origin feat/bracket-history` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/feat/bracket-history` both equaled `dff43b3d619adcaba25b6a90ed7aaa80aa8d07e3` (**MATCH**).
