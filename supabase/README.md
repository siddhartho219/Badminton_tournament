# Supabase (Postgres) Setup Guide

This repository supports **Supabase (Postgres + Realtime + Google Auth)** as a second backend behind the `lib/data/` adapter. The default backend remains **`local`**; Firebase remains intact as the tournament launch path.

## 1. Create a Supabase project

1. Go to https://supabase.com/dashboard and create a new project.
2. Wait for the database to finish provisioning.

## 2. Run the database migration

1. Open **SQL Editor → New query**.
2. Paste the contents of [`migrations/0001_init.sql`](migrations/0001_init.sql) and click **Run**.
3. This creates:
   - `public.matches` (with `CHECK` constraints matching the app's rally-log invariant)
   - `public.organizers` (lowercase email allow-list, inaccessible to `anon`/`authenticated`)
   - `public.is_verified_organizer()` (`SECURITY DEFINER` RLS helper)
   - RLS policies (public `SELECT`; verified organizer-only `INSERT`/`UPDATE`/`DELETE`)
   - Realtime publication registration for `public.matches`

## 3. Insert organizer email(s)

In **SQL Editor**, insert each organizer's **lowercase** Google email:

```sql
INSERT INTO public.organizers (email)
VALUES ('you@example.com')
ON CONFLICT (email) DO NOTHING;
```

## 4. Enable Google OAuth

1. Open **Authentication → Providers → Google** and toggle it **on**.
2. Create an OAuth 2.0 Client ID in Google Cloud Console (Web application) and copy the Client ID and Secret into Supabase.
3. Add Supabase's callback URL shown in the provider settings to Google Cloud's Authorized redirect URIs.
4. Under **Authentication → URL Configuration**, add your site's redirect URL (for example `http://localhost:3000/admin` and `https://your-domain.vercel.app/admin`).

## 5. Verify Row-Level Security (RLS)

Run [`tests/rls.sql`](tests/rls.sql) in the **SQL Editor** (or via `psql`). It runs inside a transaction and ends with `ROLLBACK`, confirming:

- `anon` can `SELECT` from `public.matches`
- `anon` **cannot** `INSERT`, `UPDATE`, or `DELETE` on `public.matches`
- `anon` cannot read `public.organizers`
- an authenticated user not in `organizers` cannot write
- an unverified organizer email cannot write
- a verified organizer email can `INSERT`/`UPDATE`/`DELETE`

## 6. Set environment variables

Copy `.env.example` to `.env.local` (never commit `.env.local`) and fill in:

```env
NEXT_PUBLIC_BACKEND=supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
NEXT_PUBLIC_ORGANIZER_EMAILS=you@example.com
```

`NEXT_PUBLIC_ORGANIZER_EMAILS` is only a UI hint. Real write protection is enforced in Postgres by Row-Level Security.

## Notes

- To stay in **local mode** (no cloud needed), keep `NEXT_PUBLIC_BACKEND=local` (or leave it unset).
- To switch back to **Firebase**, set `NEXT_PUBLIC_BACKEND=firebase` with the `NEXT_PUBLIC_FIREBASE_*` values from `.env.example`.
- Before switching production to Supabase, complete the launch gate checks in `docs/PROMPT_QUEUE.md` (migration applied, Google sign-in tested, RLS test passed, full 15-match mock tournament scored).
