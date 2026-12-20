# Progress: P5 — Live match experience + TV mode (`feat/live-tv`)

## What changed

- **Pure rally-timeline helper (`lib/rally-timeline.ts` + `lib/rally-timeline.test.ts`)**:
  - `buildRallyTimeline(events, firstServer)` derives every rally step straight from `events` and `firstServer` by reusing `applyRally`, `initialGame`, `serverOf`, and `PENALTY_AT` from `lib/rules.ts` (zero stored derived data; `lib/rules.ts` untouched).
  - Detects `penaltyDrop` (`14 → 13`), `winningPoint`, and stops once a game is won (ignoring invalid characters and trailing rallies).
  - Added 4 unit tests covering empty input, 2-serve rotation, 14→13 drop detection, and `replay()` parity.
- **Enhanced live scoreboard & `/match/[id]` (`components/Scoreboard.tsx`, `components/RallyTimeline.tsx`, `app/match/[id]/page.tsx`)**:
  - Added `hero` mode to `Scoreboard` (`text-[7rem] sm:text-[11rem] md:text-[12.5rem]` tabular numerals, bolder team names, crisp serve pill, and restrained callout scale/opacity entrance).
  - Added day-accent top hairline and animated `হোপ বল` / `গেম বল` callout banner below the scoreboard (respects `prefers-reduced-motion: reduce`).
  - Added `RallyTimeline` showing a rally momentum strip (side A in volt, side B in muted white, 14→13 penalty drops in ember) and a newest-first scrollable rally log with server name, `১৪→১৩` drop badge, `জয়` winning-point badge, and running score. Renders honest empty states for unstarted or manual-score matches.
  - Preserved immediate `<PageHeader>` rendering while `!ready`.
- **Full-screen read-only `/tv` hall display (`components/AppShell.tsx`, `app/layout.tsx`, `app/tv/page.tsx`)**:
  - Extracted `AppShell` so `/tv` renders full-screen with no global `Nav`, skip link, or `footer`, while all other routes keep the exact existing chrome.
  - Built `/tv` (read-only, zero interaction needed, huge broadcast typography) auto-cycling every 15s: **live match** (or next upcoming match when idle) → **next 3 matches** → **group tables** → **knockout bracket**.
  - Added top slide indicator bar + subtle bottom `scaleX` progress bar (static under `prefers-reduced-motion: reduce`).
- **Screenshots (`scripts/screenshots.mjs`, `docs/screenshots/`)**:
  - Added `/tv` to `scripts/screenshots.mjs` and captured `tv-390x844.png`, `tv-1280x800.png`, `match-M01-390x844.png`, and `match-M01-1280x800.png`.

## Verification steps & results

1. `npm run lint` — **exit 0**
2. `npm run typecheck` — **exit 0**
3. `npm test` — **exit 0** (6 test files passed, **41 tests passed**, including 4 new tests in `lib/rally-timeline.test.ts`)
4. `npm run build` — **exit 0** (Next.js 16.5.3 Turbopack, 10/10 static pages including `/tv`)
5. `npm install --legacy-peer-deps` — restored `playwright` after switching back from `feat/postgres` (0 vulnerabilities).
6. `npm run e2e` (local-mode in-memory build without modifying `.env.local`) — **exit 0** (4/4 suites passed).
7. `npm run screenshots` — **exit 0** (18/18 captured including `/tv`, zero console/page errors, zero horizontal overflow; reduced-motion check passed: `h1 visible: true`, `focus outline: 2px solid`).
8. Dedicated Playwright behavioral check (`1280x800`):
   - Live `/match/M01` (`events: "aaaaaaaaaaaaaab"`): `hasHopeBall: true`, `hasDropBadge: true`, `hasServe: true`.
   - `/tv` (using Playwright clock advancing 15.1s per step): `hasGlobalNav: 0`, `hasFooter: 0`, `slides: ["live", "upcoming", "groups", "bracket"]`.
9. Visually inspected `match-M01-390x844.png`, `match-M01-1280x800.png`, `tv-390x844.png`, `tv-1280x800.png`, and the live `১৩–১` rally-timeline capture: Bengali conjuncts render intact, momentum strip and `১৪→১৩` drop badge are razor-sharp, and `/tv` fills the screen cleanly with zero clutter.

## Screenshots taken

Added `tv-390x844.png`, `tv-1280x800.png` and updated `match-M01-390x844.png`, `match-M01-1280x800.png`, `admin-match-M01-390x844.png`, `admin-match-M01-1280x800.png` under `docs/screenshots/`.

## Known issues

- On `390x844` phone width, `/tv` stacks cleanly with zero overflow; it is primarily designed for large hall displays/projectors (`1280x800`+).
- Same workspace note as P1–P6: `.env.local` was ignored in memory only during local-mode e2e/screenshot runs (file untouched).
- Untracked `firestore.rules.generated` remains untouched in the working tree.

## Decisions made

- Reused `components/Scoreboard.tsx` with an optional `hero` prop rather than duplicating scoreboard markup for `/match/[id]` and `/tv`.
- Extracted `components/AppShell.tsx` so `/tv` hides the site chrome cleanly on the client without needing route-group refactoring across existing routes.
- Cut branch `feat/live-tv` from `chore/quality` as requested.

## Branch & push verification

- **Branch**: `feat/live-tv` (cut from `chore/quality`)
- **Commit hash (P5 changes)**: `96598ff7651b7713253173cace3e9b00166c9359` (`96598ff`)
- **Push check**: `git push -u origin feat/live-tv` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/feat/live-tv` both equaled `96598ff7651b7713253173cace3e9b00166c9359` (**MATCH**).
