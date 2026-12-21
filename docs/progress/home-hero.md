# Progress: P2 — Home hero with scroll-driven shuttlecock (`feat/home-hero`)

## What changed

- **`components/ShuttleHero.tsx`**:
  - Wraps the hero heading and the live/next-match card in one scroll container using `useScroll({ target: containerRef, offset: ["start start", "end center"] })` and `useTransform`.
  - Draws a pixel-measured inline SVG flight arc (subtle dashed guide + animated `pathLength` volt trail + landing target ring at the top edge of the card).
  - Positions an undistorted inline SVG shuttlecock along the path via `path.getPointAtLength(progress * length)` and rotates it to the path tangent using `translate3d(...) rotate(...)` inside `useMotionValueEvent` (transform-only, zero React re-renders during scroll, zero layout shift because the overlay is `position: absolute; inset: 0; pointer-events: none`).
  - Uses `useReducedMotion()`: when `prefers-reduced-motion: reduce` is active, renders the static landed final frame (`data-shuttle-state="landed"`, `pathLength: 1`, `yearY: 0`).
- **`components/HeroMatchCard.tsx`**:
  - Redesigned the home live/next-match card with a day-accent top hairline (`DAYS[].accent`), clearer header strip (`Badge` for `এখন চলছে` or `পরের ম্যাচ` eyebrow + match number/group/stage + day badge).
  - Stronger matchup hierarchy for scheduled matches (`text-3xl sm:text-4xl font-extrabold` team names with a `বনাম` pill divider) and a full-card clickable live link with a clear `>= 44px` `লাইভ স্কোরবোর্ড দেখুন →` CTA when live.
  - Kept the single `.pulse` indicator in `Nav` (no competing extra pulse on the hero card header badge).
- **`components/Countdown.tsx`**:
  - Added smooth ease-out count-up animation from `0` on first view (`650ms`, `requestAnimationFrame`), skipped immediately when `prefers-reduced-motion: reduce` is active.
  - Replaced the empty SSR spacer with a matching 4-column placeholder grid (`০০`) so there is zero layout shift on hydration.
- **`app/page.tsx`**:
  - Wired `ShuttleHero` and `HeroMatchCard`, and replaced `!ready` text with a fixed min-height `Card` skeleton (`min-h-[260px]`) to prevent layout shift.
- **Screenshots (`docs/screenshots/`)**:
  - Updated screenshots for all 8 routes at `390x844` and `1280x800`.

## Verification steps & results

1. `npm run lint` — **exit 0**
2. `npm run typecheck` — **exit 0**
3. `npm test` — **exit 0** (3 test files passed, 24 tests passed)
4. `npm run build` — **exit 0** (standard build, Next.js 16.5.3 Turbopack, 9/9 static pages)
5. `npm run screenshots` (local-mode in-memory build without modifying `.env.local`) — **exit 0** (16/16 screenshots, zero console/page errors, zero loading stalls, zero horizontal overflow; reduced-motion check passed: `h1 visible: true`, `focus outline: 2px solid`).
6. Dedicated Playwright scroll & reduced-motion check at `1280x800`:
   - Normal scroll (`scrollY = 0 → 260 → 520`):
     - `0`: `data-shuttle-state="flight"`, `translate3d(400px, 13px, 0px) rotate(2.43582deg)`
     - `260`: `translate3d(778.49px, 117.32px, 0px) rotate(35.3109deg)`
     - `520`: `translate3d(917px, 314px, 0px) rotate(73.8819deg)` (landed on the target ring)
   - `prefers-reduced-motion: reduce` (`scrollY = 0 → 350`):
     - `data-shuttle-state="landed"`, `translate3d(917px, 314px, 0px) rotate(73.8819deg)` before and after scrolling (`static: true`).
7. Visually inspected `home-390x844.png`, `home-1280x800.png`, `match-M01-390x844.png`, and the reduced-motion landed frame screenshot: Bengali conjuncts render intact, arc and shuttlecock align cleanly with the card's top-right target ring, zero clipping or overflow.

## Screenshots taken

Updated under `docs/screenshots/` (16 files, `fullPage: true`):
- `home-390x844.png`, `home-1280x800.png`
- `schedule-390x844.png`, `schedule-1280x800.png`
- `groups-390x844.png`, `groups-1280x800.png`
- `bracket-390x844.png`, `bracket-1280x800.png`
- `history-390x844.png`, `history-1280x800.png`
- `match-M01-390x844.png`, `match-M01-1280x800.png`
- `admin-390x844.png`, `admin-1280x800.png`
- `admin-match-M01-390x844.png`, `admin-match-M01-1280x800.png`

## Known issues

- Same workspace note as P1: `.env.local` points to a Firebase project whose `(default)` Firestore database does not exist yet, so local screenshot capture ignored `.env.local` in memory only (the file was never modified, printed, or committed).
- Untracked `firestore.rules.generated` remains untouched in the working tree (not created by this task).

## Decisions made

- Used a pixel-measured `viewBox` (`ResizeObserver`) plus an HTML-positioned shuttlecock icon (`translate3d` + `rotate`) so the shuttlecock never skews across aspect ratios (`390px` mobile vs `1280px` desktop).
- Kept the scroll arc strictly `pointer-events-none` and `aria-hidden="true"` so it never interferes with text selection, clicks, or screen readers.
- Cut branch `feat/home-hero` from `feat/design-system` as requested.

## Branch & push verification

- **Branch**: `feat/home-hero` (cut from `feat/design-system`)
- **Commit hash (P2 changes)**: `812c44b478b2d5477e9973848fe2a35ebbe7fea1` (`812c44b`)
- **Push check**: `git push -u origin feat/home-hero` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/feat/home-hero` both equaled `812c44b478b2d5477e9973848fe2a35ebbe7fea1` (**MATCH**).
