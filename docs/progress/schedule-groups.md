# Progress: P3 — Schedule + group tables (`feat/schedule-groups`)

## What changed

- **Pure helpers (`lib/schedule-helpers.ts`) + unit tests (`lib/schedule-helpers.test.ts`)**:
  - `todayDhaka(ms)` — converts epoch ms to `"YYYY-MM-DD"` in Asia/Dhaka (`UTC+6`, no DST).
  - `teamForm(teamId, matches)` — chronological `"W" | "L"` array from completed matches involving `teamId` (ignores `scheduled` and `live`; returns `[]` when none finished).
  - `pickScrollTargetMatchId(matches)` — picks first `live` match, else first `scheduled` match, else `null`.
  - `activeDayOnScroll(dayOffsets, scrollY, triggerOffset)` — pure scroll-spy selector for the active day tab.
  - Added 10 unit tests covering Dhaka midnight boundaries, chronological form ordering (including live/scheduled exclusion and teamA/teamB sides), scroll target selection, and scroll-spy thresholds.
  - Did **not** modify `lib/rules.ts`, `lib/standings.ts`, or `lib/seed.ts`.
- **Schedule page (`app/schedule/page.tsx`)**:
  - Added sticky day tabs bar directly beneath `Nav` (`sticky top-[57px] sm:top-[61px]`) with Wed/Fri/Sat/Sun accent colors from `DAYS`, active scroll-spy bottom bar (`aria-pressed`), and `>= 44px` tap targets.
  - Highlighted `"today"` (`আজ` badge + subtle volt ring on both tab and section header) using `useNow()` + `todayDhaka()`.
  - Added one-shot auto-scroll on load to `pickScrollTargetMatchId(t.views)` (skipped when `M01` is next so the header and tabs remain visible; respects `prefers-reduced-motion: reduce`), with a subtle volt ring highlighting the current/next match row.
- **Group tables (`app/groups/page.tsx`)**:
  - Switched standings rows to `<motion.tr layout="position">` so rank changes animate smoothly (respecting `<MotionConfig reducedMotion="user">`).
  - Added a clear qualification line after rank 2 (`border-b-2 border-volt-line`).
  - Kept the `টাই` badge and play-off note intact.
  - Added a `ফর্ম` column displaying compact Bengali `জ` (volt, win) / `হা` (ember, loss) pills per completed match, or `—` when none are finished yet.
  - Kept all 7 columns legible on `390px` with zero horizontal page overflow.
- **Screenshots (`docs/screenshots/`)**:
  - Recaptured all 16 screenshots across all 8 routes (`390x844` and `1280x800`).

## Verification steps & results

1. `npm run lint` — **exit 0**
2. `npm run typecheck` — **exit 0**
3. `npm test` — **exit 0** (4 test files passed, **34 tests passed**, including 10 new tests in `lib/schedule-helpers.test.ts`)
4. `npm run build` — **exit 0** (Next.js 16.5.3 Turbopack, 9/9 static pages)
5. `npm run screenshots` (local-mode in-memory build without modifying `.env.local`) — **exit 0** (16/16 captured, zero console/page errors, zero loading stalls, zero horizontal overflow; reduced-motion check passed: `h1 visible: true`, `focus outline: 2px solid`).
6. Dedicated Playwright behavioral check (`390x844`):
   - Scroll-spy on `/schedule`: `initial: "2026-12-23"` → after jumping to Saturday `afterSatJump: "2026-12-26"`.
   - With temporary browser `localStorage` (`M01` finished, `M05` finished, `M09` live):
     - `/schedule` auto-scrolled to `match-M09` (`scrollY: 987`).
     - `/groups` re-ordered Group A row 1 to `১ বিশাল–সীমান্ত ১ ১ ০ +১৫ জ` and rendered `qLines: 2` (one qualification line per group).
7. Visually inspected `schedule-390x844.png`, `schedule-1280x800.png`, `groups-390x844.png`, `groups-1280x800.png`, and the populated form-strip capture: Bengali conjuncts render intact, day accents and active underline align cleanly, all 7 group table columns fit inside `390px`.

## Screenshots taken

Updated under `docs/screenshots/` (16 files, `fullPage: true`); changed files are `schedule-390x844.png`, `schedule-1280x800.png`, `groups-390x844.png`, and `groups-1280x800.png`.

## Known issues

- When a match is live on a `390px` phone, the `লাইভ` badge in the global `Nav` bar narrows the horizontal scrollable `<nav>` slightly, partially clipping `ইতিহাস` (pre-existing mobile header trade-off; good candidate for P6/P8 polish).
- Same workspace note as P1/P2: `.env.local` points to a Firebase project whose `(default)` Firestore database does not exist yet, so local screenshot capture ignored `.env.local` in memory only (the file was not modified, printed, or committed).
- Untracked `firestore.rules.generated` remains untouched in the working tree.

## Decisions made

- Placed the new pure helpers in `lib/schedule-helpers.ts` instead of modifying `lib/standings.ts` or `lib/rules.ts` (keeps Hard Rule #3 untouched).
- Used `layout="position"` on `<motion.tr>` to avoid text stretching during row reorder animations.
- Used `useNow()` for `"today"` detection so SSR and first client render never mismatch hydration.
- Cut branch `feat/schedule-groups` from `feat/home-hero` as requested.

## Branch & push verification

- **Branch**: `feat/schedule-groups` (cut from `feat/home-hero`)
- **Commit hash (P3 changes)**: `1560b08b46606c188fd3836e75870c9bfc814276` (`1560b08`)
- **Push check**: `git push -u origin feat/schedule-groups` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/feat/schedule-groups` both equaled `1560b08b46606c188fd3836e75870c9bfc814276` (**MATCH**).
