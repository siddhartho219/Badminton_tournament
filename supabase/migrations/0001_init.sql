-- Ramkanai Tournament schema for Supabase (Postgres)
-- Stores ONLY raw rally logs and minimal metadata; scores/standings/bracket remain derived in app code.

CREATE TABLE IF NOT EXISTS public.matches (
  season integer NOT NULL,
  id text NOT NULL,
  started boolean NOT NULL DEFAULT false,
  events text NOT NULL DEFAULT '' CHECK (events ~ '^[ab]*$' AND char_length(events) < 200),
  first_server text NOT NULL DEFAULT 'a' CHECK (first_server IN ('a', 'b')),
  manual_a integer,
  manual_b integer,
  team_a text,
  team_b text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (season, id),
  CHECK ((manual_a IS NULL) = (manual_b IS NULL))
);

CREATE TABLE IF NOT EXISTS public.organizers (
  email text PRIMARY KEY CHECK (email = lower(email))
);

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizers ENABLE ROW LEVEL SECURITY;

-- Security-definer helper so RLS policies can check organizer membership
-- without exposing the organizers email list to anonymous clients.
-- Trusts ONLY top-level JWT claims (`email` and `email_verified`), never user_metadata.
CREATE OR REPLACE FUNCTION public.is_verified_organizer()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.jwt() IS NOT NULL
    AND coalesce((auth.jwt() ->> 'email_verified')::boolean, false) = true
    AND EXISTS (
      SELECT 1
      FROM public.organizers o
      WHERE o.email = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

REVOKE ALL ON FUNCTION public.is_verified_organizer() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_verified_organizer() TO anon, authenticated;

-- Public read access for spectators.
DROP POLICY IF EXISTS matches_public_read ON public.matches;
CREATE POLICY matches_public_read
  ON public.matches
  FOR SELECT
  USING (true);

-- Verified organizers only may insert, update, or delete matches.
DROP POLICY IF EXISTS matches_organizer_insert ON public.matches;
CREATE POLICY matches_organizer_insert
  ON public.matches
  FOR INSERT
  WITH CHECK (public.is_verified_organizer());

DROP POLICY IF EXISTS matches_organizer_update ON public.matches;
CREATE POLICY matches_organizer_update
  ON public.matches
  FOR UPDATE
  USING (public.is_verified_organizer())
  WITH CHECK (public.is_verified_organizer());

DROP POLICY IF EXISTS matches_organizer_delete ON public.matches;
CREATE POLICY matches_organizer_delete
  ON public.matches
  FOR DELETE
  USING (public.is_verified_organizer());

-- Keep organizers table locked down (manage rows via SQL editor / service role only).
REVOKE ALL ON public.organizers FROM anon, authenticated;

-- Add matches table to Supabase Realtime publication (idempotent).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'matches'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
  END IF;
END;
$$;
