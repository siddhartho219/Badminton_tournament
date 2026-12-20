# Architecture & Product Decisions

## 1. Firebase vs. Postgres (Supabase) behind a repository adapter

- **Context**: The tournament site needed to go live quickly on a 1-day launch schedule with minimal backend setup and strong offline behavior on court Wi-Fi. At the same time, a relational SQL schema with Row-Level Security (RLS) is a valuable portfolio and maintainability path.
- **Decision**: Keep **Firebase** (Firestore + Google Auth + persistent local cache) intact as the launch backend, keep **`local`** (`localStorage`) as the default development backend, and introduce a small backend-agnostic adapter layer in `lib/data/` (`TournamentRepository` + `AuthAdapter`) supporting `local`, `firebase`, and `supabase` selected via `NEXT_PUBLIC_BACKEND`.
- **Honest trade-off**:
  - **Firebase** launched first because setup took minutes, `persistentLocalCache` handles flaky court Wi-Fi out of the box, and `onSnapshot` works without extra SQL migration plumbing.
  - **Postgres (Supabase)** gives a real relational schema (`CHECK` constraints on `events` and `first_server`, primary key `(season, id)`), testable SQL RLS policies (`supabase/tests/rls.sql`), and avoids vendor-specific document query assumptions — at the cost of extra OAuth/migration setup and slightly less automatic offline caching than Firestore's multi-tab cache.
- **Constraint**: Do **not** switch the default backend (`local` remains default; Firebase remains the launch path until the launch gate in `docs/PROMPT_QUEUE.md` is passed on a real Supabase project).

## 2. Adding `@supabase/supabase-js`

- **Context**: Implementing the Supabase adapter in `lib/data/supabase.ts` requires Postgres queries, Realtime `postgres_changes` subscriptions, and Google OAuth.
- **Decision**: Added `@supabase/supabase-js` as a runtime dependency (installed with `--legacy-peer-deps`).
- **Consequence**: Client initialization is lazy (`getSupabase()`) and runs only when `NEXT_PUBLIC_BACKEND=supabase` with valid Supabase env vars, so `local` and `firebase` modes never open a Supabase connection.
