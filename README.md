# শ্রী শ্রী রামকানাই টুর্নামেন্ট (Ramkanai Cup 2026)

A Bengali-first web app for the **Sree Sree Ramkanai Badminton Tournament**: 8 doubles pairs, 2 groups, knockouts, live rally-by-rally scoring, and a season-by-season history page.

Built for a real local tournament with real players, spectators on phones over weak court Wi-Fi, and organizers scoring court-side.

## Why this exists

Local community tournaments usually rely on paper sheets and group-chat messages, which makes it hard for players and spectators to track standings, point differences, tiebreakers, and knockout pairings accurately. This app gives organizers a single phone-friendly scorer and gives everyone else a live, always-consistent view of the schedule, standings, and bracket.

## Features (currently implemented)

- **Home (`/`)**: Tournament hero, live/next match card with countdown (or champion banner when the final is done), recent completed results, navigation cards, and a summary of the scoring rules.
- **Schedule (`/schedule`)**: Full 15-match schedule across 4 tournament days (Wed 23 Dec, Fri 25 Dec, Sat 26 Dec, Sun 27 Dec 2026 — start times currently set to `17:00` placeholders in `lib/config.ts`).
- **Group tables (`/groups`)**: Live Group A and Group B standings with wins, losses, points for/against, point difference, and tie/play-off flagging.
- **Knockout bracket (`/bracket`)**: Semi-finals (`M13`, `M14`) and Final (`M15`) automatically populated once groups settle without ties.
- **Live match view (`/match/[id]`)**: Read-only scoreboard showing current score, server indicator, and 13/14-point callouts (`হোপ বল` / `গেম বল`).
- **History (`/history`)**: Season-by-season champions view (currently shows 2026 and an empty slot for future seasons; no fake past champions).
- **Organizer admin (`/admin` and `/admin/match/[id]`)**:
  - Choose first server and start a match.
  - Score rally-by-rally (`+1` per side) with instant undo.
  - Enter a manual final score (validated against the 15 / 0–13 rule).
  - Override knockout slots (for example, after a play-off).
  - Reset a match.
  - Protected by Google Sign-In and `firestore.rules` in Firebase mode; open in local mode.
- **Offline-friendly Firestore caching**: Configured with persistent multi-tab local cache for unstable court Wi-Fi.
- **Self-hosted Bengali & display fonts**: `@fontsource-variable/anek-bangla` and `@fontsource/barlow-condensed` (no runtime Google Fonts requests).
- **Reduced-motion support**: Wrapped in `<MotionConfig reducedMotion="user">`, with CSS reduced-motion handling.

## Tech stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript 5 (strict mode)
- **UI & Styling**: React 19, Tailwind CSS v4
- **Animation**: Motion (`motion/react`)
- **Backend (optional)**: Firebase (Cloud Firestore + Google Auth)
- **Testing**: Vitest
- **Linting**: ESLint 10 (`eslint-config-next`)

## Architecture (rally log → derived state)

Only the raw rally log (`events`: a string of `"a"` and `"b"`) and minimal match metadata (`started`, `firstServer`, optional `manual` final score, optional knockout `teamA`/`teamB` overrides) are stored per match. Score, winner, server, callouts, match status, standings, and knockout pairings are all **derived** by pure functions on the client.

```mermaid
flowchart LR
  Store["Store (localStorage or Firestore seasons/2026/matches)"] --> Normalize["normalize() MatchState"]
  Normalize --> Build["buildTournament() (lib/tournament.ts)"]
  Build --> Replay["replay(events) / serverOf() / calloutOf() (lib/rules.ts)"]
  Build --> Standings["computeStandings() (lib/standings.ts)"]
  Replay --> Views["MatchView[] (score, winner, status, server, callout)"]
  Standings --> Knockouts["Resolve knockout slots (M13, M14, M15)"]
  Views --> UI["Pages via useTournament()"]
  Knockouts --> UI
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for more detail and [docs/DECISIONS.md](docs/DECISIONS.md) for key design trade-offs.

## Scoring & tiebreak rules

Implemented in `lib/rules.ts` and `lib/standings.ts` (covered by unit tests):

- **Single game to 15**, no deuce / win-by-2.
- **14-point drop rule**: if one side is on **14** and the other side wins the rally, the rally winner gets **+1** and the side on 14 drops to **13** (unless the rally winner reaches 15 and wins). Both sides can never be on 14 at the same time, so a finished game always ends `15` vs `0–13`.
- **Serve rotation**: 2 serves each, alternating regardless of who wins the rallies.
- **Callouts**: `13` = Hope ball (`হোপ বল`), `14` = Game ball (`গেম বল`, takes priority).
- **Manual final score validation**: winner must be `15`, loser must be an integer `0–13`.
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
| Data storage | Browser `localStorage` (`ramkanai:2026`) | Cloud Firestore (`seasons/{year}/matches/{matchId}`) |
| Live updates | Current tab state | Real-time Firestore `onSnapshot` listener + local cache |
| `/admin` access | Open (no sign-in required) | Google Sign-In; UI checks `NEXT_PUBLIC_ORGANIZER_EMAILS`, enforced by `firestore.rules` |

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
6. Under **Authentication → Settings → Authorized domains**, add your deployed domain.

### 3. Tournament data to customize

- `lib/config.ts`: `SEASON`, `TOURNAMENT`, `DAYS[].start` (currently placeholder `17:00` Dhaka time, starting Wed 23 Dec 2026), `LABELS`.
- `lib/seed.ts`: team names (`TEAMS`) and match schedule (`MATCHES`).

## Scripts

```bash
npm run dev        # Start Next.js dev server
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript type check (tsc --noEmit)
npm test           # Run Vitest unit tests (once)
npm run build      # Create production build
npm run start      # Serve production build
```

Run the full verification sequence before committing:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## Deploy (Vercel)

1. Import this repository into Vercel.
2. Set the install command to `npm install --legacy-peer-deps` (if needed for ESLint 10 peer ranges).
3. Add the environment variables from `.env.example` (for Firebase mode).
4. Deploy and add the production domain to Firebase Authentication's Authorized domains.

## Project structure

```text
.
├── app/
│   ├── page.tsx                  # Home
│   ├── layout.tsx                # Root layout (self-hosted fonts, TournamentProvider)
│   ├── globals.css               # Tailwind v4 theme tokens and Bengali typography rules
│   ├── schedule/page.tsx         # Full match schedule
│   ├── groups/page.tsx           # Group A & B standings
│   ├── bracket/page.tsx          # Semi-finals and final
│   ├── history/page.tsx          # Yearly champions
│   ├── match/[id]/page.tsx       # Public live scoreboard
│   └── admin/
│       ├── page.tsx              # Organizer match list
│       └── match/[id]/page.tsx   # Live rally scorer & manual override
├── components/                   # Shared UI components (Nav, Scoreboard, MatchRow, Reveal, etc.)
├── lib/
│   ├── rules.ts                  # Pure scoring engine (15-pt, 14->13 drop, serve, callout)
│   ├── standings.ts              # Pure group standings and tiebreak order
│   ├── tournament.ts             # Pure tournament derivation (views, groups, bracket, champion)
│   ├── seed.ts                   # Teams and 15-match schedule
│   ├── config.ts                 # Season, dates, accent colors, labels, organizer emails env
│   ├── types.ts                  # Shared TypeScript types
│   ├── format.ts                 # Bengali digits (bn()), date/time formatting helpers
│   ├── firebase.ts               # Lazy browser-only Firebase app + Firestore persistent cache
│   ├── auth.ts                   # useOrganizer() hook (local bypass / Google Sign-In)
│   ├── store.tsx                 # TournamentProvider & useTournament() (localStorage / Firestore)
│   ├── useNow.ts                 # Clock hook for countdown
│   └── *.test.ts                 # Vitest unit tests for rules, standings, tournament flow
├── docs/                         # Architecture, decisions, prompt queue, task progress logs
├── firestore.rules               # Server-side Firestore security rules
└── .github/workflows/ci.yml      # CI: lint, typecheck, test, build
```

## Screenshots

Screenshots will be generated and stored in `docs/screenshots/` in an upcoming UI pass.

- Mobile (390×844): `docs/screenshots/` *(pending)*
- Desktop (1280×800): `docs/screenshots/` *(pending)*

## Roadmap

Planned work (not yet implemented):

- Reusable design system primitives (`components/ui/`) and automated Playwright screenshots.
- Scroll-driven shuttlecock hero sequence and refined next-match card.
- Sticky day tabs on `/schedule`, animated standings reorder, and team form strip on `/groups`.
- Draw-in bracket connectors and multi-season horizontal timeline on `/history`.
- Enhanced live match rally timeline and read-only `/tv` hall display mode.
- Playwright e2e tests, accessibility audit, and Lighthouse mobile audit.
- Optional Supabase/Postgres repository adapter behind `NEXT_PUBLIC_BACKEND`.

## License

[MIT](LICENSE)
