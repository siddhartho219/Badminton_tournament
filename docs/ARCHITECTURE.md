# Architecture

This document describes how the Ramkanai Tournament app stores, derives, secures, and renders tournament data.

## Core principle: store the log, derive everything else

Each match persists only a small `MatchState` document (`lib/types.ts`):

- `started: boolean` — whether the organizer has started the match.
- `events: string` — rally log made strictly of `"a"` and `"b"` characters (one per rally).
- `firstServer: "a" | "b"` — which side served first.
- `manual: { a: number; b: number } | null` — optional hand-entered final score.
- `teamA: string | null`, `teamB: string | null` — optional manual overrides for knockout slots (used after a play-off).

No score, winner, serve indicator, callout, status, standing, or bracket slot is ever stored in the database or `localStorage`.

## Pure derivation pipeline (`lib/`)

1. **`lib/rules.ts`** — Pure scoring engine:
   - `replay(events)` applies every rally sequentially via `applyRally()`.
   - First side to `15` wins; no deuce.
   - If the opponent is at `14` and loses a rally (without the winner hitting `15`), the opponent drops to `13`.
   - `serverOf(firstServer, rallies)` alternates serve every 2 rallies regardless of who wins.
   - `calloutOf(game)` returns `gameBall` (14) or `hope` (13), with `gameBall` taking priority.
   - `isValidFinalScore(a, b)` validates manual scores (`15` vs integer `0–13`).

2. **`lib/standings.ts`** — Pure group standings:
   - `computeStandings(teamIds, results)` aggregates played, won, lost, points for/against, and point difference.
   - Sorts by: wins → head-to-head (2-way ties only) → point difference → points scored.
   - Marks `tiedWithNext = true` when rows remain level after all tiebreakers (signaling a required play-off).

3. **`lib/tournament.ts`** — Full tournament snapshot:
   - `buildTournament(states)` derives a `MatchView` for all 15 matches defined in `lib/seed.ts`.
   - Computes Group A and Group B standings from finished group matches only.
   - Resolves knockout slots (`M13`, `M14`, `M15`) in priority order: manual override → auto-resolved group rank/winner (only if top 2 are not tied) → Bengali placeholder string.
   - Identifies `live`, `next`, `champion`, and `runnerUp`.

All three modules are pure TypeScript with unit tests (`lib/rules.test.ts`, `lib/standings.test.ts`, `lib/tournament.test.ts`).

## Data flow & runtime modes (`lib/store.tsx`, `lib/firebase.ts`, `lib/auth.ts`)

```mermaid
flowchart TB
  subgraph Persistence
    Local["localStorage (ramkanai:2026)"]
    FS["Cloud Firestore (seasons/2026/matches)"]
  end

  subgraph Provider["TournamentProvider (lib/store.tsx)"]
    Norm["normalize()"]
    Build["buildTournament()"]
    Ctx["useTournament() context"]
  end

  Local -->|no Firebase env vars| Norm
  FS -->|onSnapshot real-time sync| Norm
  Norm --> Build --> Ctx
  Ctx --> Pages["App Router pages (public + /admin)"]
  Pages -->|save(matchId, next)| Provider
  Provider -->|local mode| Local
  Provider -->|firebase mode| FS
```

- **Local mode**: Enabled automatically when `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, or `NEXT_PUBLIC_FIREBASE_APP_ID` is missing. Data is saved to `localStorage`, and `/admin` is open without sign-in.
- **Firebase mode**: Uses lazy browser-only Firebase initialization (`getFirebase()`) with `persistentLocalCache` and `persistentMultipleTabManager()` so spectators on poor court Wi-Fi still see cached data.

## Security model

- **Public read**: Anyone can read `seasons/{season}/matches/{matchId}`.
- **Restricted write (`firestore.rules`)**: Only an authenticated user with `email_verified == true` and an email listed in `firestore.rules` can write. Basic shape checks validate `events` (`^[ab]*$`, length `< 200`) and `firstServer` (`'a'` or `'b'`).
- **UI gating (`lib/auth.ts`, `components/AdminGate.tsx`)**: `NEXT_PUBLIC_ORGANIZER_EMAILS` controls whether the admin UI renders; it is strictly a UX hint, never the security boundary.

## Routing & rendering

- Root layout (`app/layout.tsx`) loads self-hosted fonts (`@fontsource-variable/anek-bangla` and `@fontsource/barlow-condensed`), renders the backdrop, wraps the app in `TournamentProvider` (which includes `<MotionConfig reducedMotion="user">`), and uses an explicit `{ children: React.ReactNode }` prop type so typechecking does not depend on build-generated route types.
- Pages read tournament data solely via `useTournament()`.
- Static routes (`/`, `/schedule`, `/groups`, `/bracket`, `/history`, `/admin`) prerender cleanly; dynamic routes (`/match/[id]`, `/admin/match/[id]`) render on demand.

## Typography & motion constraints

- Bengali text uses zero `letter-spacing`, no `uppercase`, line-height `>= 1.5` (`1.6` on `body`), and word/line/block animation only (never per-character splitting, which breaks conjuncts).
- Bengali digits are rendered via `bn()` (`lib/format.ts`) in prose/labels; Latin digits with `tabular-nums` are reserved for large scoreboard numerals (`.num`).
- Animations stick to `transform` and `opacity` and respect `prefers-reduced-motion`.
