# Village Cricket Live (VCL) — Production Deployment Guide

This guide covers exact, step-by-step instructions to verify, containerize, and deploy **Village Cricket Live** to **Google Cloud Run** using **GitHub** and **Google Cloud Build**, wired to Firebase project **`cricket-5a418`** (`(default)` Firestore database).

> **Safety Notice:** Nothing in this repository deploys publicly or overwrites Firestore production data automatically. Sample data seeding only runs if an authenticated Admin explicitly clicks **Seed Sample Data** inside `/admin` Settings, and `cloudbuild.yaml` sets `_ALLOW_PUBLIC_DEPLOY: 'false'` by default.

---

## 1. Prerequisites

1. Google Cloud project with billing enabled (e.g., `cricket-5a418` or your Cloud Run host project).
2. Local tools (or Cloud Shell):
   - `gcloud` CLI authenticated (`gcloud auth login`)
   - `firebase` CLI authenticated (`firebase login`)
   - GitHub repository for CI/CD triggers
   - Node.js `22.x`

Set your shell variables first:

```bash
export GCP_PROJECT_ID="cricket-5a418"
export FIREBASE_PROJECT_ID="cricket-5a418"
export REGION="asia-south1"
export AR_REPO="vcl-containers"
export SERVICE_NAME="village-cricket-live"
export ADMIN_EMAIL="mahrahi774@gmail.com"
```

---

## 2. Pre-Deployment Verification (Local)

Run the full Phase 9 test, lint, security rules, build, and server boot verification before pushing or building images:

```bash
npm ci
npm run lint
npm test
npx eslint firestore.rules
npm run build
```

Verify the production server boots cleanly on Node 22 using the compiled `dist/` bundle:

```bash
PORT=8080 NODE_ENV=production node server.ts
# In a second terminal:
curl -fsS http://127.0.0.1:8080/api/health
```

Expected `/api/health` response:
```json
{
  "status": "ok",
  "service": "village-cricket-live",
  "firebaseProjectId": "cricket-5a418",
  "firestoreDatabaseId": "(default)",
  "appCheckEnforced": false,
  "rateLimitingEnabled": true,
  "uptimeSeconds": 1,
  "timestamp": "..."
}
```

---

## 3. Firebase Configuration (Auth, Rules, Indexes, App Check)

### 3.1 Deploy Firestore Rules, Composite Indexes & Storage Rules

```bash
firebase use "${FIREBASE_PROJECT_ID}"
firebase deploy --only firestore:rules,firestore:indexes --project "${FIREBASE_PROJECT_ID}"
```

If Firebase Storage (Blaze plan) is enabled on the project for direct logo/photo file uploads:

```bash
firebase deploy --only storage --project "${FIREBASE_PROJECT_ID}"
```

> **Note:** On the Spark plan, team logos, tournament banners, and player photos work via HTTPS image URLs without requiring Storage billing.

### 3.2 Configure Firebase Authentication

1. Open **Firebase Console → Authentication → Sign-in method** and ensure **Google** is enabled.
2. Under **Authentication → Settings → Authorized domains**, add your Cloud Run service hostname (for example `village-cricket-live-xxxxx-el.a.run.app`) and any custom domain.
3. Initial administrator bootstrap is restricted to `INITIAL_ADMIN_EMAIL` (`mahrahi774@gmail.com`) with `email_verified == true`. All other Google sign-ins default to `VIEWER`.

### 3.3 Configure Firebase App Check (Recommended for Production)

1. Open **Firebase Console → App Check → Apps**, register your Web app using **reCAPTCHA v3** (or reCAPTCHA Enterprise), and copy the public **Site Key**.
2. Pass the public site key at build time (`VITE_FIREBASE_APP_CHECK_SITE_KEY`) or add `"recaptchaSiteKey"` to `firebase-applet-config.json`.
3. Set `ENFORCE_APP_CHECK=true` in your Cloud Run environment variables so Express rejects API requests missing a valid `X-Firebase-AppCheck` token.

---

## 4. Enable Google Cloud APIs & Artifact Registry

```bash
gcloud config set project "${GCP_PROJECT_ID}"

gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  logging.googleapis.com

gcloud artifacts repositories create "${AR_REPO}" \
  --repository-format=docker \
  --location="${REGION}" \
  --description="Village Cricket Live container images"
```

---

## 5. Secrets Management

- Never commit `.env` or service account private key JSON files (`.gitignore` and `.dockerignore` exclude them).
- Cloud Run authenticates Firebase Admin token verification via **Application Default Credentials (ADC)** attached to the Cloud Run runtime service account—no private key files are stored in the container.
- If you add private backend secrets (such as custom webhook keys), store them in **Google Secret Manager** and mount them at deploy time:

```bash
# Example for any optional server-only secret:
printf '%s' "your-secret-value" | gcloud secrets create VCL_WEBHOOK_SECRET --data-file=-
# Grant Cloud Run service account access:
# roles/secretmanager.secretAccessor
```

### Production Environment Variables

| Variable | Value / Description |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | `8080` (injected automatically by Cloud Run) |
| `FIREBASE_PROJECT_ID` | `cricket-5a418` |
| `INITIAL_ADMIN_EMAIL` | `mahrahi774@gmail.com` |
| `ENFORCE_APP_CHECK` | `true` (once reCAPTCHA site key is configured) |
| `RATE_LIMIT_PUBLIC_MAX` | `120` (requests per 60s window per IP) |
| `RATE_LIMIT_AUTH_MAX` | `30` (requests per 60s window per IP) |
| `RATE_LIMIT_WRITE_MAX` | `90` (requests per 60s window per IP) |
| `VITE_ENABLE_LOCAL_PREVIEW` | `false` (disabled in production build) |

---

## 6. GitHub & Google Cloud Build Automation

### 6.1 Push Code to GitHub

```bash
git init
git add .
git commit -m "chore: prepare Village Cricket Live Phase 9 production release"
git branch -M main
git remote add origin https://github.com/<YOUR_ORG_OR_USER>/village-cricket-live.git
git push -u origin main
```

GitHub Actions (`.github/workflows/ci.yml`) automatically runs:
1. TypeScript type-checking (`npm run lint`)
2. All 11 automated unit, scoring, offline sync, rules, and API security test suites (`npm test`)
3. Firestore security rules ESLint (`npx eslint firestore.rules`)
4. Vite production build (`npm run build`)
5. Live Node 22 `/api/health` startup probe

### 6.2 Connect GitHub to Google Cloud Build

1. Connect your GitHub repository in **Cloud Console → Cloud Build → Repositories (2nd gen)** or **Triggers → Connect Repository**.
2. Create a build trigger using `cloudbuild.yaml` (keeps `_ALLOW_PUBLIC_DEPLOY=false` by default so CI builds and pushes verified images without modifying public traffic):

```bash
gcloud builds triggers create github \
  --name="vcl-main-ci-build" \
  --repo-name="village-cricket-live" \
  --repo-owner="<YOUR_GITHUB_OWNER>" \
  --branch-pattern="^main$" \
  --build-config="cloudbuild.yaml" \
  --substitutions="_REGION=${REGION},_AR_REPO=${AR_REPO},_SERVICE_NAME=${SERVICE_NAME},_FIREBASE_PROJECT_ID=${FIREBASE_PROJECT_ID},_INITIAL_ADMIN_EMAIL=${ADMIN_EMAIL},_ENFORCE_APP_CHECK=true,_ALLOW_PUBLIC_DEPLOY=false"
```

---

## 7. Manual Cloud Run Deployment (After Approval)

When you have reviewed all checks and explicitly approve public deployment:

### Option A — Deploy via Cloud Build

```bash
gcloud builds submit \
  --config=cloudbuild.yaml \
  --substitutions="SHORT_SHA=$(git rev-parse --short HEAD),_REGION=${REGION},_AR_REPO=${AR_REPO},_SERVICE_NAME=${SERVICE_NAME},_FIREBASE_PROJECT_ID=${FIREBASE_PROJECT_ID},_INITIAL_ADMIN_EMAIL=${ADMIN_EMAIL},_ENFORCE_APP_CHECK=true,_ALLOW_PUBLIC_DEPLOY=true"
```

### Option B — Deploy Pre-Built Artifact Registry Image Directly

```bash
gcloud run deploy "${SERVICE_NAME}" \
  --image "${REGION}-docker.pkg.dev/${GCP_PROJECT_ID}/${AR_REPO}/${SERVICE_NAME}:latest" \
  --platform managed \
  --region "${REGION}" \
  --port 8080 \
  --min-instances 0 \
  --max-instances 5 \
  --memory 512Mi \
  --cpu 1 \
  --timeout 60 \
  --set-env-vars "NODE_ENV=production,FIREBASE_PROJECT_ID=${FIREBASE_PROJECT_ID},INITIAL_ADMIN_EMAIL=${ADMIN_EMAIL},ENFORCE_APP_CHECK=true,RATE_LIMIT_PUBLIC_MAX=120,RATE_LIMIT_AUTH_MAX=30,RATE_LIMIT_WRITE_MAX=90" \
  --allow-unauthenticated
```

---

## 8. Post-Deployment Verification & Monitoring

1. **Fetch the Cloud Run URL and verify health + public routes:**
   ```bash
   SERVICE_URL=$(gcloud run services describe "${SERVICE_NAME}" --region "${REGION}" --format='value(status.url)')
   curl -fsS "${SERVICE_URL}/api/health"
   curl -I "${SERVICE_URL}/live"
   curl -I "${SERVICE_URL}/overlay/m-101?layout=16:9"
   ```
2. **Add `SERVICE_URL` domain to Firebase Auth → Settings → Authorized domains.**
3. **Verify Cloud Logging Audit Stream:**
   In Google Cloud Console → Logs Explorer, filter structured VCL security audit logs with:
   ```text
   resource.type="cloud_run_revision"
   jsonPayload.audit=true
   ```
4. **Configure OBS Studio Browser Source:**
   - Standard 16:9 (`1920x1080`): `${SERVICE_URL}/overlay/<matchId>?layout=16:9`
   - Lower-Third (`1920x1080`): `${SERVICE_URL}/overlay/<matchId>?layout=lower-third`
   - Vertical 9:16 (`1080x1920`): `${SERVICE_URL}/overlay/<matchId>?layout=9:16`
