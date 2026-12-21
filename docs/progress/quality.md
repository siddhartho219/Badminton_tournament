# Progress: P6 — Tests, accessibility, performance (`chore/quality`)

## What changed

### 1. Playwright E2E suite (`e2e/run.mjs`) + CI integration
- Added self-contained Playwright e2e runner in `e2e/run.mjs` (using the existing `playwright` devDependency, no extra `@playwright/test` dependency added) and registered `"e2e": "node e2e/run.mjs"` in `package.json`.
- Covers all required flows in local mode against `next start` on `127.0.0.1:3105`:
  1. Score `M01` to 15 **including the 14-point penalty**: reaches `14–0` (`গেম বল` visible), opponent wins rally → `13–1` (`হোপ বল` visible), finishes `15–1` (`ম্যাচ শেষ: বিজয়ী বিমল–অনিক`).
  2. **Undo**: rolls back from finished `15–1` → live `14–1` → `13–1`, then finishes again at `15–1`.
  3. **Manual final score validation** (`M02`): rejects `15–14` and `14–10` with `role="alert"` error (`স্কোর ঠিক নয়…`), accepts `15–12` and marks match done.
  4. **Knockout slot auto-resolution**: seeds 11 group matches into browser `localStorage`, completes the final group match (`M12`) via the `/admin/match/M12` UI manual entry, and verifies `/bracket` resolves SF1 (`বিমল–অনিক` vs `সুজিত–সঞ্জয়`) and SF2 (`তীর্থ–শাওন` vs `অনুজ–জয়`) with no remaining placeholders.
  5. **Accessibility & reduced-motion smoke checks**: `html[lang="bn"]`, skip link targeting `#main-content`, visible hero `<h1>`, static landed shuttlecock (`data-shuttle-state="landed"`), and WCAG AA contrast ratios (`>= 4.5:1`).
- Updated `.github/workflows/ci.yml` to install Playwright Chromium (`npx playwright install --with-deps chromium`) and run `npm run e2e` after `npm run build`.

### 2. Accessibility pass
- **`app/layout.tsx`**: Added Bengali skip-to-main-content link (`মূল অংশে যান`) targeting `<main id="main-content" tabIndex={-1}>`. Confirmed `<html lang="bn">`.
- **`app/admin/match/[id]/page.tsx`**:
  - Added `aria-label` on knockout override `<select>` controls (`প্রথম জুটি নির্বাচন` / `দ্বিতীয় জুটি নির্বাচন`).
  - Added `aria-pressed` on first-server toggle buttons.
  - Added `aria-label` on rally `+1` buttons (`${nameOf(s)} +1 পয়েন্ট`).
  - Added `aria-label` on manual score `<input>` fields (`${nameOf("a")} স্কোর` / `${nameOf("b")} স্কোর`).
  - Wrapped validation error message in `role="alert"`.
- **`components/Nav.tsx`**: Added `aria-label="লাইভ ম্যাচ দেখুন"` on the live badge link and tightened mobile link padding (`px-1.5` vs `px-2`) when a match is live so more of the nav stays visible alongside the `লাইভ` badge on `390px`.
- **`components/Scoreboard.tsx`**: Added `aria-live="polite" aria-atomic="true"` on the scoreboard container so score updates are announced cleanly.
- **`app/groups/page.tsx`**: Added `<caption className="sr-only">গ্রুপ {g} পয়েন্ট টেবিল</caption>` and `scope="col"` on all `<th>` elements.
- Verified rendered WCAG contrast on `/` via Playwright:
  - Body text (`fg` on `bg`): **17.62:1**
  - Muted text (`muted` on `bg`): **7.66:1**
  - Hero `<h1>`: **17.62:1**

### 3. Performance wins (measured with Lighthouse mobile)
- **`app/layout.tsx`**: Removed unused `@fontsource/barlow-condensed/600.css` import (only weight `700` is used by `.num`).
- **Immediate headers & reserved loading height** (`app/schedule/page.tsx`, `app/groups/page.tsx`, `app/bracket/page.tsx`, `app/history/page.tsx`, `components/AdminGate.tsx`):
  - Rendered `<PageHeader>` immediately even while `!ready` so the real `<h1>` paints in SSR HTML instead of waiting for client hydration + `useEffect`.
  - Wrapped loading fallbacks in `min-h-[65vh]` / `55vh` / `45vh` containers so footers no longer jump down from the top of the viewport.

## Lighthouse mobile scores (real measurements)

Measured with `npx lighthouse --form-factor=mobile --screenEmulation.mobile=true` against local-mode `next start` using Playwright's Chromium binary:

### Before (after a11y fixes & font trim, before immediate headers)

| Route | Perf | A11y | BP | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 99 | 100 | 100 | 100 | 0.8 s | 0.065 | 60 ms |
| `/schedule` | 76 | 100 | 100 | 100 | 5.2 s | 0.13 | 110 ms |
| `/groups` | 77 | 100 | 100 | 100 | 5.4 s | 0.086 | 140 ms |
| `/bracket` | 80 | 100 | 100 | 100 | 5.3 s | 0.045 | 100 ms |
| `/history` | 80 | 100 | 100 | 100 | 5.2 s | 0.002 | 100 ms |
| `/match/M01` | 81 | 100 | 100 | 100 | 5.1 s | 0.002 | 90 ms |
| `/admin` | 75 | 100 | 100 | 100 | 5.5 s | 0.13 | 80 ms |
| `/admin/match/M01` | 79 | 100 | 100 | 100 | 5.5 s | 0.04 | 90 ms |

### After (immediate `<PageHeader>` + reserved loading height)

| Route | Perf | A11y | BP | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 99 | 100 | 100 | 100 | 0.8 s | 0.065 | 40 ms |
| `/schedule` | **96** | 100 | 100 | 100 | **0.8 s** | **0.003** | 210 ms |
| `/groups` | 80 | 100 | 100 | 100 | 5.4 s | **0.002** | 90 ms |
| `/bracket` | **100** | 100 | 100 | 100 | **0.8 s** | 0.052 | 50 ms |
| `/history` | **100** | 100 | 100 | 100 | **0.8 s** | 0.006 | 60 ms |
| `/match/M01` | 81 | 100 | 100 | 100 | 5.1 s | 0.001 | 80 ms |
| `/admin` | 75 | 100 | 100 | 100 | 5.5 s | 0.13 | 90 ms |
| `/admin/match/M01` | 79 | 100 | 100 | 100 | 5.6 s | 0.028 | 100 ms |

*(All 8 routes hit 100 Accessibility, 100 Best Practices, 100 SEO. `/schedule` jumped +20 Perf / −4.4s LCP / −0.127 CLS; `/bracket` and `/history` hit 100 Perf / 0.8s LCP. Remaining 75–81 Perf on `/groups`, `/match/M01`, `/admin`, and `/admin/match/M01` is because their largest painted element is client-derived data rendered after `ready`, which cannot be SSR'd without changing the client-side data model.)*

## Verification steps & results

1. `npm run lint` — **exit 0**
2. `npm run typecheck` — **exit 0**
3. `npm test` — **exit 0** (5 test files passed, 37 tests passed)
4. `npm run build` — **exit 0** (standard build, Next.js 16.5.3 Turbopack, 9/9 static pages)
5. `npm run e2e` (local-mode in-memory build without modifying `.env.local`) — **exit 0**:
   - `PASS: Score to 15 with 14-point penalty + undo`
   - `PASS: Manual final score validation (reject 15-14, 14-10; accept 15-12)`
   - `PASS: Knockout slots resolve automatically after groups finish`
   - `PASS: A11y & reduced-motion checks (lang=bn, skip link, contrast={"bodyRatio":17.62,"mutedRatio":7.66,"h1Ratio":17.62})`
6. `npm run screenshots` — **exit 0** (16/16 captured, zero console/page errors, zero horizontal overflow; reduced-motion check passed: `h1 visible: true`, `focus outline: 2px solid`).
7. Lighthouse mobile audits executed twice (before/after) across all 8 routes — exact outputs recorded above.

## Screenshots taken

All 16 screenshots refreshed under `docs/screenshots/` via `npm run screenshots`. (Countdown-only tick diffs on untouched-layout routes will be kept clean during commit.)

## Known issues

- `/groups`, `/match/M01`, `/admin`, and `/admin/match/M01` still report 75–81 Lighthouse mobile Performance (5.1–5.6 s LCP) because their largest visible element (standings table, scoreboard, or gated admin list) depends on client-side `ready` state.
- Unused starter SVGs remain in `public/` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`); left untouched as conservative cleanup.
- Same workspace note as P1–P4: `.env.local` points to a Firebase project whose `(default)` Firestore database does not exist yet, so local e2e, Lighthouse, and screenshot runs ignored `.env.local` in memory only (file untouched).
- Untracked `firestore.rules.generated` remains untouched in the working tree.

## Decisions made

- Used `node:assert/strict` + the existing `playwright` devDependency for `e2e/run.mjs` instead of adding `@playwright/test`.
- Kept `e2e/run.mjs` deterministic with `waitForScore()` (handles `AnimatePresence` rolling digit overlap) and `main [role="alert"]` (avoids colliding with Next.js's built-in `#__next-route-announcer__`).
- Cut branch `chore/quality` from `feat/bracket-history` as requested (note: task P5 was skipped per the prompt).

## Branch & push verification

- **Branch**: `chore/quality` (cut from `feat/bracket-history`)
- **Commit hash (P6 changes)**: `e05ad301178de938248c9e7458efafc4f9658980` (`e05ad30`)
- **Push check**: `git push -u origin chore/quality` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/chore/quality` both equaled `e05ad301178de938248c9e7458efafc4f9658980` (**MATCH**).
