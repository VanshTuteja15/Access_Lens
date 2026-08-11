# Design Lens

Cross-platform AI accessibility inspector (Expo + Node). Capture or upload an image → text extraction → local WCAG contrast / text-size scoring → plain-language Report.

---

## Running from a fresh clone

**No API keys, no configuration, no Firebase account needed.** Clone and run — every screen works.

```bash
git clone <this-repo>
cd <this-repo>

# Terminal 1 — analysis API
cd apps/api
npm install
npm run dev          # http://localhost:3001

# Terminal 2 — mobile app
cd apps/mobile
npm install
npx expo start
```

Then press **`a`** for an Android emulator, or scan the QR code with **Expo Go** on a physical Android device.

Create an account on the sign-up screen with any email and a password of 8+ characters. Sign-in, History, and Settings are fully live against the project's Firebase backend.

### What works without any keys

| Feature | Status |
|---|---|
| Sign up / sign in / sign out / password reset | Live |
| Scan history (synced per account) | Live |
| Settings, contrast standard, all navigation | Live |
| Camera capture and gallery upload | Live |
| Contrast & text-size scoring maths | Live |
| **Text extraction from your image** | **Demo data** |

Without an NVIDIA key the server can't read text out of a photo, so it substitutes built-in sample text regions and scores those. The Report clearly labels this with a **"Demo data"** banner — the app is not broken, it just isn't reading your specific image.

### Enabling live analysis (optional)

Get a free key at <https://build.nvidia.com/settings/api-keys>, then:

```bash
cd apps/api
cp .env.example .env.local
# paste your key into NVIDIA_EXPLAINER_API_KEY
npm run dev
```

`GET /health` reports `"mode": "live"` or `"demo"`.

### Physical device notes

The app auto-detects your computer's LAN IP from Expo Metro, so it usually just works. Requirements:

- Phone and computer on the **same Wi-Fi**
- API bound to `0.0.0.0:3001` (the default)
- Restart Expo after switching networks so Metro picks up the new IP

Override only if auto-detection fails: set `EXPO_PUBLIC_LAN_API_URL` in `apps/mobile/.env.local`.

---

## Configuration & secrets

This repo uses a two-file environment so a clone runs immediately without ever committing a secret.

| File | Committed? | Contains |
|---|---|---|
| `apps/api/.env` | Yes | Port, Firebase **project id**, model names, WCAG thresholds |
| `apps/api/.env.local` | **No** | NVIDIA API key, Firebase service-account key |
| `apps/mobile/.env` | Yes | Firebase web config, API port |
| `apps/mobile/.env.local` | **No** | Local overrides |

**Why is the Firebase web config committed?** Because it isn't a secret. Google ships those values inside the JavaScript bundle of every Firebase web app — they identify the project, they don't grant access to it. Access is controlled by [`firestore.rules`](./firestore.rules), which restricts every Scan to the account that created it. The genuinely secret values — the NVIDIA key and the service-account private key — stay in `.env.local` and are gitignored.

**Why doesn't the API need a service account?** `verifyIdToken` validates a token's signature against Google's *public* certificates and checks its claims against the project id. Service-account credentials are only required for privileged Admin SDK operations, which this API never performs. The public project id is enough.

Deploy the security rules with:

```bash
firebase deploy --only firestore:rules
```

---

## Monorepo

- `apps/api` — Express analysis API (owns all NVIDIA calls)
- `apps/mobile` — Expo Router app (Android + web)
- `CONTEXT.md` — domain language
- `architecture-and-requirements.md` / `ui-flow-and-architecture.md` — product specs
- `firestore.rules` — database access control

## Pipeline

1. `POST /analyze` with multipart `image` + `source=camera|upload` + `contrastStandard=AA|AAA`, authenticated with a Firebase ID token
2. **Text regions** extracted via NVIDIA OCR NIM, falling back to Llama vision, falling back to demo data
3. **Local WCAG contrast** measured on the OCR crops — real sRGB luminance maths, never a model guess
4. **Relative text-size** heuristic on the same boxes
5. **Vision explainer** rewrites those measured findings in plain language and adds the issues measurement can't see: layout structure and missing alt text
6. Report returned synchronously with a small thumbnail; the full-size image is discarded server-side and never stored

### What the model is and isn't allowed to do

The explainer receives the image plus the measurements as fixed evidence. It may reword an issue and may raise **new** issues, but only in the `layout` and `altText` categories that local analysis cannot reach. It can never change a measured contrast ratio, a region, a category or a severity — `mergeExplainerOutput` drops anything else. If the call fails or returns unparseable output, the Report degrades to the measured findings and is flagged `partial`, exactly as `CONTEXT.md` specifies for a Partial Report.

## API reference

| Route | Auth | Purpose |
|---|---|---|
| `GET /health` | — | Service status, `mode`, whether auth is configured |
| `POST /analyze` | Bearer | Analyze an image, return a Report |
| `GET /reports/:id` | Bearer | Re-read a recent Report from the short-lived cache |

## Env reference (`apps/api`)

| Variable | File | Purpose |
|---|---|---|
| `FIREBASE_PROJECT_ID` | `.env` | Verifies ID tokens |
| `NVIDIA_EXPLAINER_API_KEY` | `.env.local` | Enables live analysis |
| `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` | `.env.local` | Optional; privileged Admin SDK calls only |
| `TEXT_SIZE_RATIO_THRESHOLD` | `.env` | Relative height flag (default `0.035`) |
| `CONTRAST_AA_NORMAL` / `CONTRAST_AAA_NORMAL` | `.env` | WCAG thresholds (`4.5` / `7`) |

See **[docs/nvidia-models-and-api-keys.md](./docs/nvidia-models-and-api-keys.md)** for model choices and curl smoke tests.
