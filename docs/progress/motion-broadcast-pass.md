# Motion Broadcast Pass (`feat/motion-broadcast-pass`)

## Note on scope & conservative interpretation
The queued prompt specified the branch (`feat/motion-broadcast-pass` cut from `main`), the 5-stage cadence (`M0 -> M1 -> M2 -> M3 -> M4`), and all hard design/git/typography/reduced-motion rules, without inline stage briefs. Following `AGENTS.md` rule 7, we took the most conservative, high-value reading aligned with `.agents/skills/ramkanai-ui-motion/SKILL.md`: keeping the existing section-wise multi-page layout and every piece of data/logic untouched while refining broadcast motion, shared tokens, and `prefers-reduced-motion` safety.

## Stages completed (cut from `main` at `4fb3dc3`)
1. **M0 (`d0dbab3`)** — `chore: M0 add shared motion tokens, reduced-motion reveals, and page transition`
   - Added `lib/motion.ts` (`EASE_BROADCAST`, `INSTANT_TRANSITION`, `NAV_SPRING`, `DIGIT_SPRING`, `ROW_SPRING`, `REVEAL_VIEWPORT`, `broadcastTransition`, `springOrInstant`).
   - Re-exported `NAV_SPRING` / `DIGIT_SPRING` from `components/Skeleton.tsx` for backward compatibility.
   - Updated `components/Reveal.tsx` (`Reveal`, `WordReveal`) to honor `useReducedMotion()`.
   - Added subtle route transition (`opacity` + `8px` vertical settle, disabled under reduced motion, skipped on `/tv`) in `components/AppShell.tsx`.
   - Added `.card-lift` (`transform`-only micro-lift with `@media (prefers-reduced-motion: reduce)` reset) in `app/globals.css`.
2. **M1 (`2bc3852`)** — `feat: M1 refine home hero shuttlecock, spotlight wipe, and countdown motion`
   - `components/ShuttleHero.tsx`: added subtle scroll-linked headline depth (`headlineY` transform only) and 3 scroll-linked wake dots trailing the shuttlecock (`opacity: 0` under reduced motion); kept `data-shuttle-state={reduced ? "landed" : "flight"}`.
   - `components/HeroMatchCard.tsx`: added radial spotlight entrance and day-accent top hairline `scaleX` wipe; added `.card-lift` to live CTA.
   - `components/Countdown.tsx`: switched to `DIGIT_SPRING` from `lib/motion.ts` and added restrained first-view staggered cell entrance (reduced-motion safe).
   - `app/page.tsx`: added `.card-lift` to quick-nav cards and reused `EASE_BROADCAST`.
3. **M2 (`b6235f0`)** — `feat: M2 add sliding schedule day indicator and reduced-motion groups transitions`
   - `app/schedule/page.tsx`: upgraded sticky day-tab active underline to `motion.span` with `layoutId="schedule-day-indicator"` and added Knockout Stage top hairline `scaleX` wipe on view.
   - `components/MatchRow.tsx`: added `.card-lift` and hover `scale-y` accent rail emphasis (`motion-reduce` safe).
   - `app/groups/page.tsx`: honored `useReducedMotion()` on `motion.tr` (`layout={reduced ? false : "position"}`) and added staggered `FormStrip` chip entrance.
4. **M3 (`480fbad`)** — `feat: M3 polish bracket, history scroll progress, scoreboard, and rally timeline motion`
   - `app/bracket/page.tsx`: added `.card-lift` on bracket slots, reused `EASE_BROADCAST` / `REVEAL_VIEWPORT`, and added restrained trophy pop-in on champion reveal.
   - `app/history/page.tsx`: extracted `SeasonTimelineTrack` and added horizontal scroll-progress bar (`useScroll({ container: trackRef })` + `scaleX` bar in `volt`, static under reduced motion) while keeping 2026 real and future years empty.
   - `components/Scoreboard.tsx`: honored `useReducedMotion()` across `Digits`, serve pill (`AnimatePresence`), callout, and winner badge; reused `DIGIT_SPRING` and kept a single `.pulse` dot on the serve indicator.
   - `components/RallyTimeline.tsx`: added restrained entrance animation for momentum chips and newest-first rally rows (reduced-motion safe) and `tabular-nums`.
5. **M4 (this commit)** — `feat: M4 polish TV broadcast mode, fix reduced-motion hydration, and refresh screenshots`
   - `app/tv/page.tsx`: replaced width-animated slide dots with fixed-width pills + sliding `motion.span layoutId="tv-slide-indicator"` (`transform`-only), added top hairline `scaleX` wipe on `TvLiveSlide`, staggered entrances on `TvUpcomingSlide`, and `tabular-nums` on TV group table figures.
   - **Hydration fix discovered during reduced-motion verification**: switching DOM element types on `useReducedMotion()` caused React error `#418` when `prefers-reduced-motion: reduce` was active on SSR pages. Updated `AppShell.tsx`, `Reveal.tsx`, `Scoreboard.tsx`, and `Countdown.tsx` to render identical DOM trees on SSR and client while toggling `initial={reduced ? false : ...}` and `transition={reduced ? { duration: 0 } : ...}`.
   - Refreshed all 18 screenshots under `docs/screenshots/` (`390x844` and `1280x800` across all 9 routes).

## Verification results
- `npm run lint` — PASS (0 errors, 0 warnings)
- `npm run typecheck` — PASS
- `npm test` — PASS (6 files, 42 tests passed)
- `npm run build` — PASS (Next.js 16.5.3 Turbopack)
- **Bengali typography audit** (`Select-String` across changed files): ZERO `uppercase`, ZERO positive `letter-spacing`, ZERO `tracking-*` utilities; only `letter-spacing: 0` in `app/globals.css`.
- **Forbidden-file audit** (`git diff main --name-only`): `lib/rules.ts`, `lib/standings.ts`, `lib/seed.ts`, `lib/config.ts`, `firestore.rules*`, `app/admin/match/[id]/page.tsx`, `package.json`, and `.env.local` are all untouched.
- **Playwright visual + reduced-motion verification** (against `next start` on `127.0.0.1:3115` with `waitUntil: "load"` because `.env.local` keeps Firestore's live listener socket open):
  - All 18 screenshots captured cleanly with **0 console errors**, **0 page errors**, **0 horizontal overflow**.
  - Under `prefers-reduced-motion: reduce`: **0 React hydration errors (#418)**, `lang="bn"`, skip link present, `h1` opacity `1` on `/`, `/schedule`, `/groups`, `/bracket`, `/history`, `/tv`, `data-shuttle-state="landed"`, focus outline `2px solid`, body contrast `17.62`, muted contrast `7.66`.
  - Visually inspected `home-390x844`, `home-1280x800`, `schedule-1280x800`, `groups-390x844`, `bracket-1280x800`, `history-1280x800`, `match-M01-390x844`, `tv-390x844`, `tv-1280x800` — Bengali conjuncts intact, sharp hierarchy, no clipping.

## Exact steps to reproduce verification
```powershell
npm run lint
npm run typecheck
npm test
npm run build
# For local-mode Playwright e2e & screenshots (CI runs without .env.local):
npm run e2e
npm run screenshots
```

## Known issues / observations (non-blocking, pre-existing)
1. `npm run e2e` and `scripts/screenshots.mjs` wait for Playwright `networkidle`, which hangs locally when `.env.local` enables Firestore's persistent `Listen/channel` stream. In CI (without `.env.local`), both run in local mode. Local verification used a scratch Playwright runner with `waitUntil: "load"`; `.env.local`, `e2e/run.mjs`, and `scripts/screenshots.mjs` were left untouched.
2. `/match/[id]` renders a `PageHeader` without an `<h1>` (eyebrow + description only) — pre-existing from earlier passes.
3. `WordReveal` uses `mr-[0.25em]` on `inline-block` word spans without a whitespace text node between them, so `innerText` concatenates `ব্যাডমিন্টনটুর্নামেন্ট` visually spaced correctly (pre-existing).
4. On `390x844` full-page stitched screenshots, the fixed bottom mobile nav bar appears partway down the stitched image (`y = 844`); this is expected Playwright `fullPage: true` behavior for `position: fixed`.

## Decisions recorded
- Keep `main` completely untouched; all work pushed exclusively to `feat/motion-broadcast-pass`.
- No new dependencies added (used existing `motion` `^15.0.3` and CSS).
- Always keep identical DOM structure between SSR and client when reading `useReducedMotion()` to prevent React hydration mismatch `#418`.
