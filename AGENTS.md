<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project rules: Ramkanai Tournament site

Badminton tournament web app (8 doubles pairs, 2 groups, knockouts, yearly history). Bengali-first UI.
Stack: Next.js (App Router) · TypeScript · Tailwind v4 · Motion (`motion/react`) · Firebase · Vitest.
The owner is a student building this as a public portfolio project and will REVIEW EVERYTHING in the morning.
Optimise for code the owner can read, explain and defend, not for clever code.

## Commands (all must pass before every commit)
`npm run lint && npm run typecheck && npm test && npm run build`
Install with `npm install --legacy-peer-deps`.

## Hard rules: never do these
1. Never commit or print secrets: `.env*` (except `.env.example`), service-account JSON, private keys.
2. Never push to `main`. Never force-push. Never rewrite published history. Work on a branch per task.
3. Never change `lib/rules.ts` scoring behaviour, `lib/standings.ts` tiebreak order, or the match schedule/teams in
   `lib/seed.ts` unless the task says so. These encode the organizers' rules. If you think one is wrong, write the
   concern in `docs/DECISIONS.md` and leave the code alone.
4. Never invent data: no fake results, fake players, fake past champions, fake testimonials. Empty states instead.
5. Never add or upgrade a core dependency (framework, DB client, auth, animation lib) without recording why in
   `docs/DECISIONS.md`. Prefer what is already installed.
6. Never weaken `firestore.rules` or any row-level-security policy. Never put organizer emails in the client as the only check.
7. Do not stop to ask questions during an unattended run. Take the most conservative reading, note it in
   `docs/progress/<task>.md`, continue. If blocked after 3 attempts, write `docs/progress/BLOCKED-<task>.md` and stop.

## Architecture principles (keep)
- Only the rally log is stored per match (`events` = "a"/"b" per rally). Score, winner, serve, status, standings and the
  bracket are DERIVED in pure functions (`lib/rules.ts`, `lib/standings.ts`, `lib/tournament.ts`). Never store derived data.
- Pure logic in `lib/` has unit tests. UI reads from `useTournament()` only.
- Without Firebase env vars the app runs in "local mode" (localStorage). Keep that working: it is the dev experience.

## Bengali typography
- No `letter-spacing`, no `uppercase`, no per-character text splitting/animation (breaks conjuncts). Animate by word/line/block.
- Line-height >= 1.5 for Bengali body text. Keep fonts self-hosted (`@fontsource*`), no Google Fonts requests at build time.
- UI strings are Bengali. Digits: Bengali digits via `bn()` in text; Latin digits only for big scoreboard numerals.

## Motion & performance
- Animate `transform`/`opacity` only. Respect `prefers-reduced-motion` (the app wraps `MotionConfig reducedMotion="user"`; scroll-linked effects must also degrade to static).
- Mobile first: design at 390px wide, then scale up. Assume a mid-range phone on weak court wifi. No autoplay video, no big libraries.
- Use the `ramkanai-ui-motion` skill for any visual/animation work.

## Git workflow
- One task = one branch (`feat/...`, `chore/...`, `fix/...`) cut from `main` unless the task says otherwise.
- Conventional commits (`feat: ...`, `fix: ...`, `docs: ...`, `test: ...`, `chore: ...`), small and logical.
- Stage explicit paths (`git add path1 path2`), never `git add -A`/`.`. Check `git status` and `git diff --staged` before each commit.
- After the final commit of every task, push the branch with `git push -u origin <branch>`, then VERIFY it: run `git fetch origin` and compare `git rev-parse HEAD` with `git rev-parse origin/<branch>`. They must match. Record the branch name, the commit hash, and the result of this check in docs/progress/<task>.md. If the push fails, retry once. If it still fails, do not stop: keep the commits local and write PUSH-FAILED, the error message and the branch name at the top of the progress file.
- After each task write `docs/progress/<task>.md`: what changed, how to verify (exact steps), screenshots taken, known issues, decisions made.
- Verification means running it: build passes, tests pass, and for UI work take Playwright screenshots at 390px and 1280px.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
