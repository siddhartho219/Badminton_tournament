# সিদ্ধিরগঞ্জ ব্যাডমিন্টন টুর্নামেন্ট ২০২৬ (Siddhirganj Badminton Tournament)

A Bengali-first (with instant **BN / EN** toggle) web app for the **Siddhirganj Badminton Tournament (2026)**: 8 doubles pairs, 2 groups, knockouts, live rally-by-rally scoring, Web Push alerts, and a season-by-season history archive.

**Live site:** [https://badminton-tournament-siddhirganj.vercel.app](https://badminton-tournament-siddhirganj.vercel.app)

Built for a real local tournament with players, spectators on phones over weak court Wi-Fi, and organizers scoring court-side.

## Why this exists

Local community tournaments usually rely on paper sheets and group-chat messages, which makes it hard for players and spectators to track standings, point differences, tiebreakers, and knockout pairings accurately. This app gives organizers a single thumb-friendly umpire console and gives everyone else a live, always-consistent view of the schedule, standings, and bracket.

## Features

- **Home (`/`)**: Stadium floodlight haze, perspective court lines (`HeroCourtLines`), volumetric snowfall (`WinterMist`), scroll-linked shuttlecock hero (`ShuttleHero`), frosted-glass `HeroMatchCard` (automatically skips postponed matches and respects rescheduled `dateOverride` / `timeOverride` order), live countdown, `CopyScoreButton`, highlighted **Enable Live Alerts** button (`PushAlertButton`), compact navbar bell icon (with one-time mobile coachmark pill + desktop hover tooltip), recent results, and a scoring rules summary.
- **Schedule (`/schedule`)**: Full 15-match schedule across 4 tournament nights (**Wed 23 Dec**, **Fri 25 Dec**, **Sat 26 Dec**, **Sun 27 Dec 2026**) with real Dhaka-time slots (**9:00 PM**, **9:40 PM**, **10:20 PM**; est. 30 min + up to 10 min changeover), sticky day tabs with scroll-spy, postponed status badges, dynamic new-day sections for rescheduled matches, and a dedicated Knockout Stage (`TBD`) card.
- **Group tables (`/groups`)**: Live Group A and Group B standings with wins, losses, point difference, form guide, and tie/play-off flagging.
- **Knockout bracket (`/bracket`)**: Semi-finals (`M13`, `M14`) and Final (`M15`), automatically populated once groups settle without ties.
- **Live match view (`/match/[id]`)**: Read-only scoreboard showing current score, server indicator, 13/14-point callouts (`হোপ বল` / `গেম বল`), rally-by-rally timeline (`RallyTimeline`), and `CopyScoreButton`.
- **TV / hall display (`/tv`)**: Distraction-free full-screen scoreboard mode.
- **History (`/history`)**: Season-by-season champions archive (shows 2026 and open slots for future seasons — no fake past champions).
- **Admin Umpire Console (`/admin` and `/admin/match/[id]`)**:
  - Focused `AdminHeader` (hides public nav links and mobile bottom tab bar; top-left `← Public Site`, top-right `BN / EN` toggle).
  - Full **BN / EN** i18n across headings, KPIs, controls, badges, and empty/loading states.
  - KPI summary strip with completion bar, featured live/next/champion CTA card, dynamic day grouping, and visible knockout section (`M13–M15`).
  - Pre-match first-server coin toss, thumb-friendly `+1` scoring pads with serve `1/2`–`2/2` indicator, instant undo, and inline two-step guarded reset (`GuardedReset`).
  - Compact horizontal `RallyTape` (highlighting `14→13` penalty drops) and non-blocking `PushStatusPill`.
  - Knockout manual team overrides with two-step **Reset Teams** button, validated manual final score entry, and **Postpone / Reschedule** panel (`ReschedulePanel`) with date/time pickers and quick actions for the next match on that day (swap slots, pull forward, or custom time).
  - Protected by Google Sign-In and `firestore.rules` in Firebase mode; open in local mode.
- **Web Push & Sharing**:
  - Live Web Push milestone alerts (`start`, `hope`, `gameBall`, `final`) via `web-push` and `/api/notify`.
  - Scheduled daily morning reminder via Vercel Cron (`vercel.json` → `/api/notify/reminders?mode=morning`, `0 4 * * *` UTC / 10:00 AM Asia/Dhaka).
  - Dynamic **Open Graph** (`app/opengraph-image.tsx`, `1200×630` PNG) and Twitter Card metadata (`app/layout.tsx`) for crisp WhatsApp/Messenger link previews.
- **Offline-friendly & accessible**: Persistent multi-tab Firestore local cache for weak court Wi-Fi, self-hosted fonts (`@fontsource-variable/anek-bangla`, `@fontsource/barlow-condensed`), and `prefers-reduced-motion` support via `<MotionConfig reducedMotion="user">`.

## Tech stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript 5 (strict mode)
- **UI & Styling**: React 19, Tailwind CSS v4
- **Animation**: Motion (`motion/react`)
- **Backend (optional)**: Firebase (Cloud Firestore + Google Auth)
- **Notifications**: Web Push (`web-push` + Vercel Cron)
- **Testing**: Vitest & Playwright
- **Linting**: ESLint 10 (`eslint-config-next`)

## Architecture (rally log → derived state)

Only the raw rally log (`events`: a string of `"a"` and `"b"`) and minimal match metadata (`started`, `firstServer`, optional `manual` final score, optional knockout `teamA`/`teamB` overrides, optional `dateOverride`/`timeOverride`/`postponed` schedule fields) are stored per match. Score, winner, server, penalty-drop count, callouts, match status, standings, and knockout pairings are all **derived** by pure functions.

```mermaid
flowchart LR
  Store["Store (localStorage or Firestore seasons/2026/matches)"] --> Normalize["normalize() MatchState"]
  Normalize --> Build["buildTournament() (lib/tournament.ts)"]
  Build --> Replay["replay(events) / serverOf() / calloutOf() (lib/rules.ts)"]
  Build --> Standings["computeStandings() (lib/standings.ts)"]
  Replay --> Views["MatchView[] (score, winner, status, server, callout, effectiveDay)"]
  Standings --> Knockouts["Resolve knockout slots (M13, M14, M15)"]
  Views --> UI["Pages via useTournament()"]
  Knockouts --> UI
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for more detail and [docs/DECISIONS.md](docs/DECISIONS.md) for key design trade-offs.

## Scoring & tiebreak rules

Implemented in `lib/rules.ts` and `lib/standings.ts` (covered by unit tests):

- **Single game to 15**, no deuce / win-by-2.
- **14-point drop rule (max 2 drops per team per match)**: if a side is on **14** and the other side wins the rally, the rally winner gets **+1** and the side on 14 drops to **13** — **capped at `MAX_PENALTY_DROPS = 2` drops per team per match** (derived during `replay()` with zero schema migration). Once a team has absorbed 2 drops, losing at 14 keeps them immune at **14**, so `14–14` and `15–14` finishes are possible in live rally play.
- **Serve rotation**: 2 serves each, alternating regardless of who wins the rallies.
- **Callouts**: `13` = Hope ball (`হোপ বল`), `14` = Game ball (`গেম বল`, takes priority).
- **Manual final score validation**: `isValidFinalScore()` currently requires `15` vs an integer `0–13`.
- **Group tiebreakers**:
  1. Match wins
  2. Head-to-head (2-way ties only)
  3. Point difference (`pf - pa`)
  4. Points scored (`pf`)
  5. Still level → play-off (`tiedWithNext: true`; organizer assigns knockout teams manually in `/admin`).

## Local mode vs. Firebase mode

| Aspect | Local mode (default) | Firebase mode |
| --- | --- | --- |
| Activation | Leave Firebase env vars empty | Set `NEXT_PUBLIC_FIREBASE_*` in `.env.local` |
| Data storage | Browser `localStorage` (keyed by `SEASON` in `lib/store.tsx`) | Cloud Firestore (`seasons/{year}/matches/{matchId}`) |
| Live updates | Current tab state | Real-time Firestore `onSnapshot` listener + local cache |
| `/admin` access | Open (no sign-in required) | Google Sign-In; UI checks `NEXT_PUBLIC_ORGANIZER_EMAILS`, enforced by `firestore.rules` |
| Web Push alerts | Disabled (`PushStatusPill` shows local mode) | Enabled with `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and server push credentials |

## Setup

### 1. Local development

```bash
npm install --legacy-peer-deps   # required due to ESLint 10 peer ranges
cp .env.example .env.local       # optional; leave values empty for local mode
npm run dev                      # http://localhost:3000
```

### 2. Firebase mode (production)

1. In the Firebase Console, create a project and add a **Web app**.
2. Copy the config values into `.env.local` (matching [.env.example](.env.example)).
3. Create a **Firestore Database** in production mode.
4. In **Authentication**, enable the **Google** sign-in provider.
5. Add the organizer's lowercase Google email(s) to both:
   - `NEXT_PUBLIC_ORGANIZER_EMAILS` (UI hint only), and
   - [firestore.rules](firestore.rules) (the real write protection), then publish the rules.
6. Under **Authentication → Settings → Authorized domains**, add your deployed domain (`badminton-tournament-siddhirganj.vercel.app`).

### 3. Tournament data to customize

- `lib/config.ts`: `SEASON`, `TOURNAMENT`, `DAYS` (dates, accents, and `21:00` Dhaka start times), `MATCH_MINUTES`, `MATCH_GAP_MINUTES`, `LABELS`.
- `lib/seed.ts`: team names (`TEAMS`) and 15-match schedule (`MATCHES`).

## Scripts

```bash
npm run dev          # Start Next.js dev server
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript type check (tsc --noEmit)
npm test             # Run Vitest unit tests (once)
npm run build        # Create production build
npm run start        # Serve production build
npm run screenshots  # Capture Playwright screenshots into docs/screenshots/
npm run e2e          # Run Playwright end-to-end tests (local mode)
npm run deploy:rules # Deploy Firestore security rules
```

Run the full verification sequence before committing:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## Deploy (Vercel)

1. Import this repository into Vercel.
2. Set the install command to `npm install --legacy-peer-deps` (if needed for ESLint 10 peer ranges).
3. Add the environment variables from `.env.example` (Firebase + Web Push VAPID keys + cron secret as needed).
4. `vercel.json` configures the daily morning reminder cron at `0 4 * * *` UTC (10:00 AM Asia/Dhaka).
5. Deploy and add the production domain to Firebase Authentication's Authorized domains.

## Project structure

```text
.
├── app/
│   ├── page.tsx                     # Home (hero, frosted match card, countdown, alerts, rules)
│   ├── layout.tsx                   # Root layout, self-hosted fonts, OG/Twitter metadata
│   ├── opengraph-image.tsx          # Dynamic 1200×630 PNG social preview card
│   ├── globals.css                  # Tailwind v4 theme tokens, specular glass & Bengali rules
│   ├── schedule/page.tsx            # Dynamic day-grouped match schedule + sticky tabs
│   ├── groups/page.tsx              # Group A & B standings
│   ├── bracket/page.tsx             # Semi-finals and final
│   ├── history/page.tsx             # Yearly champions
│   ├── tv/page.tsx                  # Full-screen hall display mode
│   ├── match/[id]/page.tsx          # Public live scoreboard & rally timeline
│   ├── admin/
│   │   ├── page.tsx                 # Organizer Match Control Center (KPIs, CTA, days + TBD)
│   │   └── match/[id]/page.tsx      # Umpire Console (+1 pads, rally tape, reschedule, team reset)
│   └── api/notify/                  # Web Push milestone & scheduled reminder API routes
├── components/
│   ├── admin/                       # AdminHeader, AdminMatchRow, GuardedReset, PushStatusPill, RallyTape, ReschedulePanel
│   ├── ui/                          # Badge, Button, Card, PageHeader, Section, Stat
│   └── *.tsx                        # AppShell, Nav, HeroMatchCard, HeroCourtLines, WinterMist, PushAlertButton, CopyScoreButton, Scoreboard, etc.
├── lib/
│   ├── rules.ts                     # Pure scoring engine (15-pt, max 2 14→13 drops, serve, callouts)
│   ├── standings.ts                 # Pure group standings & tiebreak order
│   ├── tournament.ts                # Pure derivation (effectiveDay, startsAt, next, bracket, champion)
│   ├── schedule-helpers.ts          # Dynamic day grouping, form guide, scroll-spy helpers
│   ├── push.ts                      # Milestone detection & bilingual Web Push payload builders
│   ├── i18n.tsx                     # BN / EN dictionary, weekday/date/time formatting
│   ├── seed.ts                      # Teams and 15-match schedule
│   ├── config.ts                    # Season, dates, accents, start times, labels
│   ├── types.ts                     # Shared TypeScript types
│   ├── firebase.ts / auth.ts / store.tsx
│   └── *.test.ts                    # Vitest unit tests
├── e2e/                             # Playwright end-to-end tests
├── scripts/                         # Screenshot capture & rules deployment scripts
├── docs/                            # Architecture and decision records (ARCHITECTURE.md, DECISIONS.md)
├── firestore.rules                  # Server-side Firestore security rules
├── vercel.json                      # Daily morning push reminder cron
└── .github/workflows/ci.yml         # CI: lint, typecheck, test, build
```

## License

[MIT](LICENSE)
