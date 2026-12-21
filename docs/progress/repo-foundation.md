# Progress: P0 — Repo foundation (`chore/repo-foundation`)

## What changed

- **`app/layout.tsx`**: Replaced the build-generated `LayoutProps<"/">` type with `{ children: React.ReactNode }` so `npm run typecheck` succeeds on a clean clone before `.next/` exists. No runtime or visual behaviour changed.
- **`AGENTS.md`**: Replaced the push rule under `## Git workflow` with the push-and-verify rule (`git push -u origin <branch>`, `git fetch origin`, compare `git rev-parse HEAD` with `git rev-parse origin/<branch>`, retry once on failure, record `PUSH-FAILED` if still failing) and removed the duplicate fallback bullet.
- **`README.md`**: Rewritten to cover what the app is, why it exists, currently implemented features only, tech stack, mermaid architecture diagram (rally log → derived state), scoring & tiebreak rules, local vs. Firebase mode, setup, scripts, Vercel deploy steps, project structure, screenshots placeholders (`docs/screenshots/`), and roadmap.
- **`LICENSE`**: Added MIT License (2026).
- **`docs/ARCHITECTURE.md`**: Documented the rally-log → derived-state pipeline, `lib/` pure modules, runtime modes, Firestore security model, routing, and Bengali typography/motion constraints.
- **`docs/DECISIONS.md`**: Recorded key decisions: derived-state design, Firebase for the initial launch (with local mode), 15-point / no-deuce / 14→13 drop rules, Bengali typography rules, and the explicit prop type in `app/layout.tsx`.
- **`.github/workflows/ci.yml`**: Added GitHub Actions workflow installing with `npm install --legacy-peer-deps` and running `lint`, `typecheck`, `test`, and `build` in that order.
- **`.gitignore`**: Verified existing rules ignore `node_modules`, `.next/`, `.env*` (except `.env.example`), and `*.tsbuildinfo`. No edits needed.

## Verification steps & results

Ran on Windows PowerShell after deleting `.next`:

1. Verified `.gitignore` with `git check-ignore -v`:
   - `node_modules` → `.gitignore:4:/node_modules`
   - `.next` → `.gitignore:17:/.next/`
   - `.env` → `.gitignore:34:.env*`
   - `.env.local` → `.gitignore:34:.env*`
   - `.env.example` → not ignored (`!.env.example` in `.gitignore:35`)
   - `tsconfig.tsbuildinfo` → `.gitignore:41:*.tsbuildinfo`
2. Deleted `.next` (`Remove-Item -Path '.next' -Recurse -Force`).
3. Ran checks in exact order:
   - `npm run lint` → exit 0 (`eslint` passed with no warnings/errors)
   - `npm run typecheck` → exit 0 (`tsc --noEmit` passed with no `.next/` directory)
   - `npm test` → exit 0 (3 test files passed, 24 tests passed)
   - `npm run build` → exit 0 (Next.js 16.5.3 Turbopack compiled and generated 9/9 static pages)

## Screenshots

N/A — P0 is documentation, CI configuration, and a TypeScript prop annotation fix with no visual UI changes. Screenshot automation (`docs/screenshots/`) is planned for P1.

## Known issues

- `lib/config.ts` still uses placeholder `17:00` start times for `DAYS[].start` (pre-existing; organizer must update before the tournament).
- `firestore.rules` still contains placeholder `'organizer@example.com'` (pre-existing; organizer must update before deploying Firebase mode).
- `README.md` references `docs/screenshots/` as a placeholder until P1 adds Playwright screenshot generation.

## Decisions made

- Kept `app/layout.tsx` change strictly limited to the prop type (`LayoutProps<"/">` → `{ children: React.ReactNode }`) as requested.
- Did not alter any scoring logic, standings tiebreaks, schedule/team seed data, or `firestore.rules`.
- Configured GitHub Actions CI to use Node 22 and run `npm install --legacy-peer-deps`, `lint`, `typecheck`, `test`, and `build` in that exact order on all branch pushes and pull requests to `main`.
- Added MIT License with copyright `Ramkanai Tournament Contributors`.

## Branch & push verification

- **Branch**: `chore/repo-foundation`
- **Commit hash (P0 changes)**: `4c4cc4ee0a8f6bfbadeaf9993fbf30f14b7e1c8c` (`4c4cc4e`)
- **Push check**: `git push -u origin chore/repo-foundation` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/chore/repo-foundation` both equaled `4c4cc4ee0a8f6bfbadeaf9993fbf30f14b7e1c8c` (**MATCH**).
