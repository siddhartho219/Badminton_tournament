# Progress: P7 — Postgres track (`feat/postgres`)

## What changed

- **Repository & auth adapter layer (`lib/data/`)**:
  - `types.ts` — `BackendMode` (`"local" | "firebase" | "supabase"`), `TournamentRepository` (`subscribe(season, cb, onError)`, `save(season, matchId, state)`, optional `reset`), `AuthUser`, and `AuthAdapter`.
  - `normalize.ts` — pure, adapter-independent `normalize()` handling both camelCase (localStorage/Firestore) and snake_case (Supabase Postgres) match shapes, sanitizing `events` to `[ab]*`, validating finite manual score pairs, and defaulting invalid `firstServer` to `"a"`; plus pure `toSupabaseRow()`.
  - `local.ts` — moved existing `localStorage` (`ramkanai:${season}`) persistence and no-op auth behind `createLocalRepository()` / `createLocalAuth()`.
  - `firebase.ts` — moved existing Firestore `onSnapshot`/`setDoc` and Google Sign-In logic behind `createFirebaseRepository()` / `createFirebaseAuth()`.
  - `supabase.ts` — added lazy browser-only `@supabase/supabase-js` client, `createSupabaseRepository()` (initial fetch + Realtime `postgres_changes` channel + `upsert`), and `createSupabaseAuth()` (Google OAuth + session listener).
  - `index.ts` — pure `resolveBackendMode(raw, configured)` selector driven by `NEXT_PUBLIC_BACKEND` (`local` default | `firebase` | `supabase`, falling back safely to `local` if credentials are missing) plus `createRepository()` / `createAuth()`.
  - `normalize.test.ts` — 8 unit tests covering `normalize()`, `toSupabaseRow()`, and `resolveBackendMode()`.
- **Store & auth wrappers**:
  - `lib/store.tsx` — thin provider delegating to `createRepository(BACKEND_MODE)`; same public `useTournament()` API (`mode` widened to `BackendMode`).
  - `lib/auth.ts` — thin hook delegating to `createAuth(BACKEND_MODE)`; same public `useOrganizer()` API.
- **Environment example (`.env.example`)**:
  - Added `NEXT_PUBLIC_BACKEND=local`, `NEXT_PUBLIC_SUPABASE_URL=`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY=` (empty placeholders only).
- **Supabase SQL & documentation**:
  - `supabase/migrations/0001_init.sql` — creates `public.matches` (`PRIMARY KEY (season, id)`, `CHECK` constraints on `events`, `first_server`, and paired manual scores) and `public.organizers` (lowercase email allow-list, revoked from `anon`/`authenticated`). Enables RLS on both, defines `SECURITY DEFINER` `public.is_verified_organizer()` trusting top-level JWT `email` + `email_verified` claims (never `user_metadata`), adds public `SELECT` + verified-organizer `INSERT`/`UPDATE`/`DELETE` policies, and registers `public.matches` in `supabase_realtime`.
  - `supabase/tests/rls.sql` — transactional test (ends in `ROLLBACK`) proving `anon` can `SELECT` but cannot `INSERT`/`UPDATE`/`DELETE` on `public.matches` or read `public.organizers`, non-organizer and unverified organizer emails cannot write, and a verified organizer can `INSERT`/`UPDATE`/`DELETE`.
  - `supabase/README.md` — exact setup steps (create project, run migration, insert organizer email, enable Google OAuth, run RLS test, set env vars).
- **Decisions (`docs/DECISIONS.md`)**:
  - Added honest Firebase-vs-Postgres trade-off record and documented adding `@supabase/supabase-js` (installed with `--legacy-peer-deps`).

## Verification steps & results

1. `npm install @supabase/supabase-js --legacy-peer-deps` — **exit 0** (0 vulnerabilities)
2. `npm run lint` — **exit 0**
3. `npm run typecheck` — **exit 0**
4. `npm test` — **exit 0** (4 test files passed, **32 tests passed**, including 8 new tests in `lib/data/normalize.test.ts`)
5. `npm run build` — **exit 0** (Next.js 16.5.3 Turbopack, 9/9 static pages)

## Screenshots

N/A — P7 introduces backend adapters, SQL migrations, and documentation with no visual UI changes (and `feat/postgres` is intentionally cut from `main`, not from the design branches).

## Known issues

- Supabase SQL (`0001_init.sql` and `tests/rls.sql`) was **not** executed against a live Supabase Postgres instance because no Supabase project or credentials exist yet; run both after provisioning per `supabase/README.md`.
- Because `feat/postgres` is cut from `main` (before `chore/repo-foundation`), `app/layout.tsx` on this branch still uses `LayoutProps<"/">` and `docs/DECISIONS.md` was created fresh here. Merging `chore/repo-foundation` before `feat/postgres` may require combining the two `docs/DECISIONS.md` files (kept minimal for an easy merge).
- Untracked `firestore.rules.generated` remains untouched in the working tree.

## Decisions made

- Installed `@supabase/supabase-js` for the Postgres/Realtime/OAuth client and recorded why in `docs/DECISIONS.md`.
- Kept `local` as the default backend (`NEXT_PUBLIC_BACKEND=local`) and left `lib/rules.ts`, `lib/standings.ts`, `lib/seed.ts`, and `firestore.rules` untouched.
- Used a `SECURITY DEFINER` helper `public.is_verified_organizer()` in Postgres RLS so organizer emails are never readable by anonymous clients, and intentionally avoided trusting user-editable `user_metadata`.
- Cut branch `feat/postgres` directly from `main` as requested.

## Branch & push verification

- **Branch**: `feat/postgres` (cut from `main`)
- **Commit hash (P7 changes)**: `d428813b4201199f45d2a09ba9514ea7b5eb7d9f` (`d428813`)
- **Push check**: `git push -u origin feat/postgres` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/feat/postgres` both equaled `d428813b4201199f45d2a09ba9514ea7b5eb7d9f` (**MATCH**).
