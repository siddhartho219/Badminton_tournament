# Antigravity prompt queue

Paste ONE block at a time into the queue, in this order. Each prompt is self-contained and assumes `AGENTS.md` and the
`ramkanai-ui-motion` skill are loaded. Every prompt ends with the same closing clause (shown once below as `[CLOSE]`).

`[CLOSE]` = "Finish by running `npm run lint && npm run typecheck && npm test && npm run build`. Write
`docs/progress/<task>.md` (what changed, exact verification steps, screenshots, known issues, decisions). Commit with
conventional commits, staging explicit paths only. Push the branch (never main). Then stop."

## Before you sleep: preflight (10 minutes, do not skip)
1. Run the TRIAL prompt below. Confirm it finished with NO approval popups and produced a pushed branch. If a popup
   appears, fix the Allow list now. Antigravity's auto-run setting has been reported unreliable, so the queue can
   silently stall on the first approval prompt.
2. Confirm the agent sees the rules: ask "which project rules and skills are you using?" It should mention
   AGENTS.md and ramkanai-ui-motion. If not, paste AGENTS.md into Settings > Rules.
3. Allow list: `npm`, `npx`, `node`, `git status/diff/add/commit/switch/checkout/push -u origin`, `ls`, `cat`.
   Deny list: `rm -rf`, `git push --force`, `git push origin main`, `git reset --hard`, `curl`/`wget` to unknown hosts.

### TRIAL
"Create branch `chore/trial` from main. Add one line 'Trial run OK' to `docs/progress/trial.md`. Run the full check
command. Commit and push the branch. Then stop."

---

## P0: Repo foundation + proper README  (branch `chore/repo-foundation`)
Goal: the repo looks professional to a reviewer and is reproducible.
- Rewrite `README.md`: what it is, why (a real tournament, real users), feature list, tech stack, architecture diagram
  (mermaid) showing rally log -> derived state, the scoring rules, local mode vs Firebase mode, setup, scripts, deploy
  (Vercel), project structure, roadmap. Add a "Screenshots" section with placeholders pointing to `docs/screenshots/`.
  Do NOT claim features that do not exist.
- Add `LICENSE` (MIT), `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (record: derived-state design, Firebase for the
  1-day launch, why no deuce, Bengali typography rules).
- Add GitHub Actions `.github/workflows/ci.yml`: install with `--legacy-peer-deps`, lint, typecheck, test, build.
- Verify `.gitignore` excludes `.env*` except `.env.example`, `.next`, `node_modules`.
- Do not change app code. [CLOSE]

## P1: Design system pass  (branch `feat/design-system`)
Goal: consistent, modern, non-templated look using the existing dark scoreboard language.
- Extract reusable components in `components/ui/`: `Section`, `Card`, `Badge` (group/day/status variants), `Button`,
  `Stat`, `PageHeader`. Replace ad-hoc markup across pages. Visual refinement only: type scale, spacing rhythm, thin rules,
  better hierarchy. Keep all behaviour and text.
- Add Playwright (devDependency) + `scripts/screenshots.mjs` that screenshots every route at 390x844 and 1280x800 into
  `docs/screenshots/`. Serve with `next start`. Record the dependency in `docs/DECISIONS.md`.
- Use the `ramkanai-ui-motion` skill. [CLOSE]

## P2: Home hero with scroll-driven shuttlecock  (branch `feat/home-hero`)
- Scroll sequence in the hero: a shuttlecock follows an SVG arc across the first 1.5 screens of scroll, ends "landing"
  on the next-match card. Count-up numbers for the countdown on first view. Reduced-motion: static final frame.
- Redesign the live/next-match card: stronger hierarchy, team names large, day accent, clear live state.
- Must stay readable and fast on a 390px phone. No layout shift. [CLOSE]

## P3: Schedule + group tables  (branch `feat/schedule-groups`)
- Schedule: sticky day tabs with scroll-spy (Wed/Fri/Sat/Sun accent colours), "today" highlighted, auto-scroll to the
  current/next match on load.
- Groups: standings rows animate their re-order with `layout` when results change; clear qualification line after rank 2;
  tie badge and play-off note remain. Add a "form" strip (W/L per match) per team.
- Add unit tests for any new pure helper. [CLOSE]

## P4: Bracket + History  (branch `feat/bracket-history`)
- Bracket: draw-in connectors (SVG pathLength), winner path highlighted, champion reveal moment when the final is done.
- History: horizontal scroll timeline of seasons (scroll-snap). Only 2026 is real; later years render as empty
  "coming" slots. No fake champions. Data structure ready for multiple seasons (`seasons/{year}`) but do not change the DB layer. [CLOSE]

## P5: Live match experience + TV mode  (branch `feat/live-tv`)
- `/match/[id]`: larger, more dramatic scoreboard, rally-by-rally timeline (derived from `events`), serve indicator,
  hope ball / game ball callouts with a restrained animation.
- New `/tv` route for a screen at the hall: full-screen, auto-cycles live match -> next 3 matches -> group tables -> bracket
  every 15s; huge type; no interaction needed; reduced-motion safe. Keep it read-only. [CLOSE]

## P6: Tests, accessibility, performance  (branch `chore/quality`)
- Add Playwright e2e tests (in `e2e/`, run in local mode): score a match to 15 incl. the 14-point penalty, undo, manual
  final score validation, and a knockout slot resolving after groups finish. Add `npm run e2e`; include in CI.
- Accessibility pass: contrast, focus order, `aria-label`s, `lang="bn"`, reduced motion. Fix what you find.
- Performance: report Lighthouse mobile scores per route in `docs/progress/quality.md`; fix cheap wins (images, fonts, bundle).
  Do not claim scores you did not measure. [CLOSE]

## P7: Postgres track  (branch `feat/postgres`, cut from `main`, NOT from a design branch)
Goal: add Supabase (Postgres) as a second backend behind an adapter, keeping Firebase and local mode working.
- Introduce `lib/data/` with a small `TournamentRepository` interface (`subscribe(season, cb)`, `save(season, id, state)`)
  and auth interface. Implement `firebase`, `local`, `supabase` adapters. Select via `NEXT_PUBLIC_BACKEND`
  (`local` default | `firebase` | `supabase`). Move existing logic from `lib/store.tsx` / `lib/auth.ts` behind it without
  changing behaviour. Unit-test the adapter-independent `normalize`.
- `supabase/migrations/0001_init.sql`: tables `matches(season int, id text, started bool, events text CHECK (events ~ '^[ab]*$'),
  first_server text CHECK in ('a','b'), manual_a int, manual_b int, team_a text, team_b text, updated_at timestamptz,
  PRIMARY KEY (season, id))` and `organizers(email text primary key)`. Enable RLS: public SELECT; INSERT/UPDATE/DELETE only
  when `(auth.jwt() ->> 'email')` is in `organizers` and the email is verified. Add the table to the realtime publication.
  Add `supabase/README.md` with exact steps (create project, run migration, insert organizer email, enable Google provider,
  set env vars). Add `supabase/tests/rls.sql` showing anon cannot write.
- You cannot create the Supabase project or see real credentials. Write code, SQL and docs only; use `.env.example` for new vars.
  Document the Firebase-vs-Postgres trade-off in `docs/DECISIONS.md` (honest: Firebase launched first; Postgres is the
  relational/portfolio path).
- Do not switch the default backend. [CLOSE]

## P8 (optional, only if everything above is green): Final polish  (branch `chore/final-polish`)
- Re-run screenshots, update README screenshots section with the real files, fix any copy/spacing inconsistencies,
  update roadmap. No new features. [CLOSE]

---

## Morning review checklist (you, not the agent)
- `git log --oneline` per branch; read each diff. Do not merge what you cannot explain.
- Run `npm run dev`, score a fake match in `/admin`, check phone width in browser devtools.
- Merge order: P0 -> P1 -> P2..P6. Postgres (P7) merges only after the launch gate below.

## Launch gate (decide by Tuesday evening)
Ship the Firebase version on Tuesday no matter what. Switch to Postgres only if ALL are true: migration applied on a real
Supabase project, Google sign-in works, anon cannot write (tested), a full mock tournament (all 15 matches) was scored on
the deployed site, and you can explain the RLS policy. Never change the backend after Tuesday night.
