# Progress: P1 — Design system pass (`feat/design-system`)

## What changed

- **Design tokens & global accessibility (`app/globals.css`)**:
  - Extended `@theme` with `--color-line-strong`, `--color-volt-soft`, `--color-volt-line`, `--color-ember-soft`, and `--color-ember-line`.
  - Slightly brightened `--color-muted` from `#8b978f` to `#98a49c` for stronger dark-mode contrast.
  - Added global `:focus-visible` outline (`2px solid var(--color-volt)`, `outline-offset: 2px`) so keyboard tabbing is clearly visible.
  - Standardized `.eyebrow` (`0.875rem`, `font-weight: 700`, `letter-spacing: 0`, `line-height: 1.5`).
- **Reusable UI primitives (`components/ui/`)**:
  - `Section.tsx` — section wrapper with optional accent bar, title, right-aligned meta slot, and thin bottom rule.
  - `Card.tsx` — scoreboard card container with `default`, `elevated`, `volt`, `ember`, and `dashed` variants and consistent padding scale.
  - `Badge.tsx` — `neutral`, `group`, `day` (via `DAYS[].accent`), and `status` (`live`, `done`, `scheduled`, `tie`, `hope`, `gameBall`, `winner`) variants with optional single `pulse` ring. No `uppercase` or `letter-spacing`.
  - `Button.tsx` — `primary`, `secondary`, `outline`, `danger`, and `ghost` variants with `>= 44px` minimum tap target across all sizes (`sm`, `md`, `lg`) plus `buttonClassName` helper.
  - `Stat.tsx` — value + label readout supporting tabular Barlow Condensed (`.num`) for Latin scoreboard digits and bold Anek Bangla for Bengali digits.
  - `PageHeader.tsx` — consistent editorial header with optional back link (`>= 44px` tap target), eyebrow, title, description, right-aligned actions slot, and thin bottom rule.
  - `index.ts` — barrel re-export.
- **Shared components refined**:
  - `components/Nav.tsx` — uses `Badge` for live state, `aria-label="মূল মেনু"`, `aria-current="page"`, `min-h-[44px]` tap targets, and tightened mobile (`390px`) spacing so all 5 Bengali links fit cleanly without clipping.
  - `components/MatchRow.tsx` — subtle day-accent left bar, thin vertical divider after match number, `Badge` for group/stage/live, `min-h-[68px]` tap target.
  - `components/Countdown.tsx` — uses `Stat` inside consistent `grid-cols-4` cards.
  - `components/RulesCard.tsx` — uses `Card` and `Section` with thin divider rule and volt dot markers.
  - `components/Scoreboard.tsx` — uses `Badge` for hope/game ball/winner and semantic `volt-line`/`volt-soft` tokens.
  - `components/AdminGate.tsx` — uses `Card` and `Button`.
- **Pages refined (all behaviour and Bengali text preserved)**:
  - `app/page.tsx`, `app/schedule/page.tsx`, `app/groups/page.tsx`, `app/bracket/page.tsx`, `app/history/page.tsx`, `app/match/[id]/page.tsx`, `app/admin/page.tsx`, `app/admin/match/[id]/page.tsx`.
  - Removed hard-coded hex colors (`#c8ff3a` → `var(--color-volt)` in `app/bracket/page.tsx`, `#fff` → `var(--color-fg)` via `Badge` in `app/page.tsx`).
  - Fixed a flex height bug in `app/bracket/page.tsx`'s `Connector` SVG by wrapping it in `relative hidden w-16 shrink-0 md:block` with `absolute inset-0 h-full w-full` so the volt bracket lines span both semi-finals on desktop.
- **Playwright & screenshots**:
  - Added `playwright` as a `devDependency` (`package.json`, `package-lock.json`) and recorded it in `docs/DECISIONS.md`.
  - Added `scripts/screenshots.mjs` and `"screenshots": "node scripts/screenshots.mjs"` in `package.json`.
  - Serves `next start` on `127.0.0.1:3100`, screenshots all 8 routes (`/`, `/schedule`, `/groups`, `/bracket`, `/history`, `/match/M01`, `/admin`, `/admin/match/M01`) at `390x844` and `1280x800` into `docs/screenshots/`, fails if a page gets stuck on `"লোড হচ্ছে…"` or has horizontal overflow, collects console/page errors, and verifies `prefers-reduced-motion: reduce` + focus outline visibility.

## Verification steps & results

1. `npm run lint` — **exit 0**
2. `npm run typecheck` — **exit 0**
3. `npm test` — **exit 0** (3 test files, 24 tests passed)
4. `npm run build` — **exit 0** (standard build, Next.js 16.5.3 Turbopack, 9/9 static pages)
5. `npm run screenshots` (built in local mode without modifying `.env.local` using an in-memory `NODE_OPTIONS` preload so `onSnapshot` doesn't stall on an uninitialized remote Firestore DB):
   - **exit 0** — all 16 screenshots captured, zero console/page errors, zero loading stalls, zero horizontal overflow.
   - Reduced-motion check passed (`h1 visible: true`, `focus outline: 2px solid`).
6. Visually inspected screenshots for Bengali conjunct rendering, contrast, spacing, mobile nav fit, and bracket connector alignment:
   - Caught and fixed mobile nav clipping of `ইতিহাস` at `390x844`.
   - Caught and fixed desktop SVG connector height collapse on `bracket-1280x800.png`.
   - Bengali conjuncts (`শ্রী শ্রী রামকানাই`, `টুর্নামেন্ট`, `র‍্যালি`, `সেমিফাইনাল`, `খেলার নিয়ম`, etc.) render intact across all inspected pages.
7. Verified zero hard-coded hex colors remain in `app/` or `components/` (`app/globals.css` holds all theme tokens).

## Screenshots taken

Saved under `docs/screenshots/` (16 files, all captured at `fullPage: true`):

- `home-390x844.png`, `home-1280x800.png`
- `schedule-390x844.png`, `schedule-1280x800.png`
- `groups-390x844.png`, `groups-1280x800.png`
- `bracket-390x844.png`, `bracket-1280x800.png`
- `history-390x844.png`, `history-1280x800.png`
- `match-M01-390x844.png`, `match-M01-1280x800.png`
- `admin-390x844.png`, `admin-1280x800.png`
- `admin-match-M01-390x844.png`, `admin-match-M01-1280x800.png`

## Known issues

- When running `npm run build && npm run screenshots` in this workspace directly, `.env.local` points to a Firebase project whose `(default)` Firestore database does not exist yet, so `onSnapshot` retries indefinitely and leaves pages on `লোড হচ্ছে…`. Local-mode screenshot capture therefore ignored `.env.local` in memory only (the file was not modified, printed, or committed). Once the Firestore `(default)` database is created (or when `.env.local` is absent), `npm run screenshots` works directly without any override.
- `lib/config.ts` still has placeholder `17:00` start times for `DAYS[].start`, and `firestore.rules` still has placeholder `'organizer@example.com'` (pre-existing launch items).
- `README.md` still links to `docs/screenshots/` as pending; updating README with real embedded screenshots is planned for P8.

## Decisions made

- Avoided adding extra styling libraries (no CVA/clsx/tailwind-merge); kept `components/ui/` plain TypeScript + Tailwind v4 tokens so the code is easy to read and defend.
- Enforced `>= 44px` minimum height on all `Button` sizes, nav links, and back links.
- Added `playwright` as a `devDependency` and documented the choice in `docs/DECISIONS.md`.
- Cut branch `feat/design-system` from `chore/repo-foundation` as requested.

## Branch & push verification

- **Branch**: `feat/design-system` (cut from `chore/repo-foundation`)
- **Commit hash (P1 changes)**: `fa4328f603780bde030dbfa3d837d424c925999d` (`fa4328f`)
- **Push check**: `git push -u origin feat/design-system` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/feat/design-system` both equaled `fa4328f603780bde030dbfa3d837d424c925999d` (**MATCH**).
