# রামকানাই টুর্নামেন্ট: Badminton Tournament Site

Live schedule, live scoreboard, group tables, auto-built knockout bracket and a per-year history for the
Sree Sree Ramkanai badminton tournament. Bengali-first UI.

**Stack:** Next.js (App Router) · TypeScript · Tailwind v4 · Motion · Firebase (Firestore + Google sign-in) · Vitest

## Run it

```bash
npm install --legacy-peer-deps   # (eslint 10 vs. some peer ranges)
npm run dev                      # http://localhost:3000
npm test                         # rules + standings + tournament-flow tests
```

With no `.env.local`, the app runs in **local mode**: scores are saved in your browser only. Good for development.
`/admin` is open in local mode.

## Go live (Firebase)

1. Firebase console → create project → add a **Web app** → copy the config into `.env.local` (see `.env.example`).
2. Build → **Firestore Database** → create (production mode). Build → **Authentication** → enable **Google**.
3. Put the organizer's Google email(s) in `NEXT_PUBLIC_ORGANIZER_EMAILS` **and** in `firestore.rules`, then paste the
   rules into Firestore → Rules → Publish. *The rules are the real protection; the env var is only a UI hint.*
4. Authentication → Settings → Authorized domains: add your deployed domain.
5. Deploy (Vercel is easiest): import the repo, add the same env vars, deploy.

## Things you must edit

- `lib/config.ts` → `DAYS[].start`: **placeholder start times (17:00)**; set the real ones. Dates assume Wed 23 Dec 2026.
- `lib/seed.ts` → team names and the schedule.
- `lib/config.ts` → `LABELS` for the 13/14-point callouts.

## Rules implemented (`lib/rules.ts`)

- One game, first to **15** wins, no deuce.
- If a side is on **14** and the other side wins the rally → other side **+1**, the 14-side drops to **13**.
  (So both sides can never be on 14, and the loser always finishes 0-13.)
- **2 serves** each, alternating regardless of who wins the rallies.
- Group tiebreakers (`lib/standings.ts`): wins → head-to-head (2-way ties only) → point difference → points scored →
  play-off (flagged in the table; organizer sets the knockout teams by hand in admin).

## Design decisions worth explaining in an interview

- **Only the rally log is stored** (`"aabab…"`). Score, winner, serve, status, standings and the bracket are all *derived*,
  so undoing a point or fixing a result can never leave the table out of sync.
- The rules engine is a pure function with tests, including a randomized invariant check (500 games).
- Per-year history: data lives under `seasons/{year}/matches/{id}`; a new year is a new season.
- Bengali typography: no per-letter text animation and no letter-spacing (both break conjuncts).

## Roadmap

1. Scroll-driven shuttlecock hero, draw-in bracket (started), horizontal champions timeline.
2. English toggle. 3. Archive seasons into the History page. 4. CSV export.
