# Progress: Firebase production setup (`chore/firebase-setup`)

## What was done (verified)

1. **Firebase project & Web app** (via Firebase CLI `16.0.1`; no Firebase MCP server was attached in this session):
   - Found existing project **`ramkanai-cup-2026`** (display name: `Ramkanai Cup 2026`, state: `ACTIVE`).
   - Found existing Web app **`ramkanai-cup-web`** (`1:1043703824799:web:fc119485d2051d87ebbdaa`).
   - Fetched its Web SDK config and wrote `.env.local` (gitignored, never committed) with all variable names from `.env.example`, setting `NEXT_PUBLIC_ORGANIZER_EMAILS` to `ORGANIZER_EMAIL`.
2. **Firestore database provisioned (free tier, no billing enabled)**:
   - Checked `firestore:databases:list` — initially empty (`[]`).
   - Created database `(default)` with `--location asia-south1 --edition standard` (`FIRESTORE_NATIVE`, `freeTier: true`, `pointInTimeRecoveryEnablement: DISABLED`, `realtimeUpdatesMode: ENABLED`).
3. **Firebase CLI config & privacy-safe rules deployment**:
   - Kept `firestore.rules` in git with the placeholder `'organizer@example.com'` (`ORGANIZER_EMAIL` is never stored in any tracked file).
   - Added `firebase.json` (Firestore rules only, pointing to `firestore.rules.generated`; **no Firebase Hosting**, deploy target is Vercel).
   - Added `.firebaserc` (`default: "ramkanai-cup-2026"`).
   - Updated `.gitignore` to ignore `firestore.rules.generated`, `.firebase/`, and `firebase-debug.log`.
   - Added `scripts/deploy-rules.mjs` and `"deploy:rules": "node scripts/deploy-rules.mjs"` in `package.json`. It reads `NEXT_PUBLIC_ORGANIZER_EMAILS` from `.env.local`, injects it into `firestore.rules.generated` (without printing any email), and runs `npx -y firebase-tools@latest deploy --only firestore:rules`.
   - Ran `npm run deploy:rules` — **exit 0**: rules compiled and released to `cloud.firestore`.
   - Verified locally (without printing the email):
     - `firestore.rules` template has placeholder `true`, has `ORGANIZER_EMAIL` `false`.
     - `firestore.rules.generated` has placeholder `false`, has `ORGANIZER_EMAIL` `true`.
4. **Live Firestore REST API verification (`seasons/2026/matches/M01`)**:
   - Unauthenticated **`GET`** → HTTP **`404`**, error status **`NOT_FOUND`** (`PERMISSION_DENIED: false`) — confirms unauthenticated **read is allowed**.
   - Unauthenticated **`PATCH`** (write) → HTTP **`403`**, error status **`PERMISSION_DENIED`** (`Missing or insufficient permissions.`) — confirms **deny-by-default write protection is live**.
5. **Clean checks (with `.env.local` present)**:
   - Deleted `.next`.
   - `npm run lint` — **exit 0**
   - `npm run typecheck` — **exit 0**
   - `npm test` — **exit 0** (6 test files, 41 tests passed)
   - `npm run build` — **exit 0** (Next.js 16.5.3 Turbopack, 10/10 static pages)
6. **Firebase mode verification (`next dev` + Playwright)**:
   - `/admin`: `hasLocalBanner: false`, `hasOrganizerHeading: true`, `hasGoogleLogin: true`.
   - `/`: `homeLoaded: true`.
   - `firestoreNotFoundWarnings: 0`, `errorCount: 0`.

## What could NOT be done via CLI/MCP

- No Firebase MCP server was attached in this session, so all remote operations used `npx -y firebase-tools@latest` and the public Firestore REST API.
- Firebase CLI `16.0.1` has **no `firestore:rules:get` subcommand**, so I could not read the deployed rules source text back directly from the server. Instead I verified both (a) `firestore.rules.generated` locally before/after deploy (placeholder gone, `ORGANIZER_EMAIL` present) and (b) live server enforcement via the REST API (`GET` allowed, `PATCH` → `403 PERMISSION_DENIED`).
- Firebase CLI cannot enable Google Sign-In in Firebase Authentication, add Authorized domains, or configure Vercel environment variables.

## MANUAL STEPS FOR OWNER

1. **Double-check deployed Firestore rules (optional visual check)**
   - Go to [Firebase Console](https://console.firebase.google.com/project/ramkanai-cup-2026/firestore/rules) → **Build → Firestore Database → Rules**.
   - Confirm `'organizer@example.com'` is **gone** and `ORGANIZER_EMAIL` is listed in lowercase.
2. **Enable Google as a sign-in provider**
   - Go to **Firebase Console → Build → Authentication → Get started** (if not yet initialized).
   - Open **Sign-in method → Add new provider → Google**.
   - Toggle **Enable**, choose a **Project support email** (`ORGANIZER_EMAIL`), and click **Save**.
3. **Add Authorized domains**
   - Go to **Firebase Console → Build → Authentication → Settings → Authorized domains**.
   - Confirm `localhost` is listed (for local testing).
   - After deploying to Vercel, click **Add domain** and add your Vercel production domain (e.g. `your-app.vercel.app`, and any custom domain).
4. **Configure Vercel environment variables**
   - In your Vercel project → **Settings → Environment Variables**, add the 5 variables from your local `.env.local`:
     - `NEXT_PUBLIC_FIREBASE_API_KEY`
     - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
     - `NEXT_PUBLIC_FIREBASE_PROJECT_ID` (`ramkanai-cup-2026`)
     - `NEXT_PUBLIC_FIREBASE_APP_ID`
     - `NEXT_PUBLIC_ORGANIZER_EMAILS` (`ORGANIZER_EMAIL`, lowercase)
   - Set install command on Vercel to `npm install --legacy-peer-deps` if needed for ESLint 10 peer ranges.
   - Trigger a redeploy after saving the environment variables.
5. **Verify end-to-end Google sign-in & scoring on the deployed site**
   - Open `/admin` on the deployed site, click **Google দিয়ে লগইন**, sign in with `ORGANIZER_EMAIL`, score a test rally on `M01`, confirm it shows live on another device/incognito tab, then reset `M01`.
6. **Note on existing local branch**
   - A local unpushed branch named `chore/firebase-setup` already existed at `chore/repo-foundation` (`37cb1f3`) with no unique commits; it was moved cleanly to `feat/live-tv` (`83c3b01`) before committing these changes.

## Privacy check

- Verified `ORGANIZER_EMAIL` does **not** appear in any tracked file, diff, progress log, or commit message.
- `.env.local`, `firestore.rules.generated`, `.firebase/`, and `firebase-debug.log` are ignored by `.gitignore`.

## Branch & push verification

- **Branch**: `chore/firebase-setup` (cut from `feat/live-tv`)
- **Commit hash (setup changes)**: `d6b988e3aad30a6a904322fa9e8ff388b6f308bd` (`d6b988e`)
- **Push check**: `git push -u origin chore/firebase-setup` succeeded (exit 0); after `git fetch origin`, `git rev-parse HEAD` and `git rev-parse origin/chore/firebase-setup` both equaled `d6b988e3aad30a6a904322fa9e8ff388b6f308bd` (**MATCH**).
