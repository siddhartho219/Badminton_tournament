-- RLS verification script for Supabase (run inside SQL Editor or psql).
-- Wraps everything in a transaction and ends with ROLLBACK so no test rows persist.

BEGIN;

-- Seed one organizer email for test purposes (rolled back at the end).
INSERT INTO public.organizers (email)
VALUES ('organizer-test@example.com')
ON CONFLICT (email) DO NOTHING;

-- 1. Anonymous user: SELECT must succeed, INSERT/UPDATE/DELETE must fail with insufficient_privilege (42501).
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{}', true);

SELECT count(*) FROM public.matches;

DO $$
BEGIN
  INSERT INTO public.matches (season, id, started, events, first_server)
  VALUES (2026, 'M99', true, 'aaa', 'a');
  RAISE EXCEPTION 'FAIL: anon INSERT should have been blocked by RLS';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS: anon INSERT blocked by RLS';
END;
$$;

DO $$
BEGIN
  UPDATE public.matches SET events = 'bbb' WHERE season = 2026 AND id = 'M99';
  IF FOUND THEN
    RAISE EXCEPTION 'FAIL: anon UPDATE should have been blocked by RLS';
  END IF;
  RAISE NOTICE 'PASS: anon UPDATE blocked by RLS';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS: anon UPDATE blocked by RLS';
END;
$$;

DO $$
BEGIN
  DELETE FROM public.matches WHERE season = 2026 AND id = 'M99';
  IF FOUND THEN
    RAISE EXCEPTION 'FAIL: anon DELETE should have been blocked by RLS';
  END IF;
  RAISE NOTICE 'PASS: anon DELETE blocked by RLS';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS: anon DELETE blocked by RLS';
END;
$$;

DO $$
BEGIN
  PERFORM count(*) FROM public.organizers;
  RAISE EXCEPTION 'FAIL: anon should not be able to read public.organizers';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS: anon cannot read public.organizers';
END;
$$;

-- 2. Authenticated user NOT listed in organizers: INSERT must fail.
SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"email":"random@example.com","email_verified":true,"role":"authenticated"}',
  true
);

DO $$
BEGIN
  INSERT INTO public.matches (season, id, started, events, first_server)
  VALUES (2026, 'M99', true, 'aaa', 'a');
  RAISE EXCEPTION 'FAIL: non-organizer INSERT should have been blocked by RLS';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS: non-organizer INSERT blocked by RLS';
END;
$$;

-- 3. Organizer email with email_verified = false: INSERT must fail.
SELECT set_config(
  'request.jwt.claims',
  '{"email":"organizer-test@example.com","email_verified":false,"role":"authenticated"}',
  true
);

DO $$
BEGIN
  INSERT INTO public.matches (season, id, started, events, first_server)
  VALUES (2026, 'M99', true, 'aaa', 'a');
  RAISE EXCEPTION 'FAIL: unverified organizer INSERT should have been blocked by RLS';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS: unverified organizer INSERT blocked by RLS';
END;
$$;

-- 4. Verified organizer email: INSERT, UPDATE, and DELETE must succeed.
SELECT set_config(
  'request.jwt.claims',
  '{"email":"organizer-test@example.com","email_verified":true,"role":"authenticated"}',
  true
);

INSERT INTO public.matches (season, id, started, events, first_server)
VALUES (2026, 'M99', true, 'aba', 'a');

UPDATE public.matches SET events = 'abab' WHERE season = 2026 AND id = 'M99';
DELETE FROM public.matches WHERE season = 2026 AND id = 'M99';

DO $$
BEGIN
  RAISE NOTICE 'PASS: verified organizer INSERT/UPDATE/DELETE succeeded';
END;
$$;

ROLLBACK;
