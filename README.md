# Village Cricket Live (VCL)

**Tagline:** *YOUR GAME. YOUR BROADCAST.*

A cricket live scoring, tournament management, and OBS Studio broadcasting platform built for local tournaments across Bangladesh (Tape Tennis, Hard Tennis, and Leather Ball cricket).

---

## Architecture Overview

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Framer Motion (`motion/react`), Firebase Web SDK (`Auth`, `Cloud Firestore` realtime `onSnapshot`, `Storage`, `App Check`), IndexedDB offline scoring queue.
- **Backend (`server.ts`):** Node.js 22 + Express.js designed for Google Cloud Run (`0.0.0.0:$PORT`).
  - Verifies Firebase ID tokens (`firebase-admin/auth`) and optional App Check tokens on protected scoring endpoints.
  - Commits immutable match scoring events to Firestore (`matches/{matchId}/events/{eventId}`) using idempotency preconditions (`currentDocument.exists = false`) and the caller's verified Bearer token enforced by `firestore.rules`.
  - Exposes `GET /api/health` for Cloud Run readiness/liveness probes.
- **Database (`Cloud Firestore`):**
  - Top-level collections: `users`, `tournaments`, `teams`, `players`, `matches`, `activity_logs`
  - Match subcollections: `innings`, `deliveries`, `events`, `score_state`, `broadcast_settings`
  - Schema, rules, indexes & Storage rules: `firebase-blueprint.json`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `firebase.json`, `security_spec.md`
- **Firebase Authentication & RBAC:**
  - Google Sign-In (`email_verified == true` required) with `ADMIN`, `SCORER`, and `VIEWER` roles.
  - Public sign-ups default to `VIEWER` and cannot self-register as `ADMIN`. Initial Admin provisioning is restricted to `INITIAL_ADMIN_EMAIL` (`POST /api/auth/bootstrap-admin`), and Admins assign `SCORER` roles + `assignedMatchIds` via `/admin` Settings.
- **Firebase Storage:**
  - `team-logos/{teamId}/*` and `player-photos/{playerId}/*` with 2 MB size cap and `image/png|jpeg|webp` validation in `storage.rules`.

---

## Application Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Public Landing Page & Match Center | Public |
| `/login` | Firebase Google Sign-In | Public |
| `/admin` | Tournament, Team, Player & Match Operations Console | `ADMIN` / `SCORER` |
| `/scoring/:matchId` | Mobile-First Ball-by-Ball Scorer & Offline Queue | `ADMIN` / `SCORER` |
| `/live` | Public Live Matches Hub & Directory | Public |
| `/live/:matchId` | Public Live Scorecard, Commentary & Tournament Points Table | Public |
| `/scorecard/:matchId` | Full Public Batting, Bowling & Fall of Wickets Scorecard | Public |
| `/tournament/:tournamentId` | Public Tournament Standings, ICC NRR, Fixtures & Leaderboards | Public |
| `/overlay/:matchId` | Transparent OBS Studio Broadcast Overlay (`?layout=16:9`, `lower-third`, `9:16`) | Public |

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run automated logic, scoring engine, offline queue, rules & API security test suite
npm test

# Lint Firestore security rules
npx eslint firestore.rules

# Type-check TypeScript
npm run lint

# Build production bundle
npm run build

# Start Express + Vite full-stack dev server on port 3000
npm run dev
```

---

## OBS Studio Browser Source Setup

1. Open OBS Studio and add a **Browser** source to your stream scene.
2. Set the URL to:
   - **Standard 16:9 Broadcast:** `https://<your-cloud-run-url>/overlay/<matchId>?layout=16:9`
   - **Compact Lower-Third:** `https://<your-cloud-run-url>/overlay/<matchId>?layout=lower-third`
   - **Vertical 9:16 Reels/Shorts:** `https://<your-cloud-run-url>/overlay/<matchId>?layout=9:16`
3. Set Width/Height to `1920 x 1080` (or `1080 x 1920` for vertical).
4. Leave Custom CSS blank (or transparent background enabled) — VCL enforces true alpha transparency on `/overlay/:matchId`.

---

## Google Cloud Run & CI/CD Deployment

See **[DEPLOY.md](./DEPLOY.md)** for the full production deployment checklist, GitHub Actions (`.github/workflows/ci.yml`), Google Cloud Build (`cloudbuild.yaml`), Firebase App Check, Secret Manager, and Cloud Run deployment commands.
