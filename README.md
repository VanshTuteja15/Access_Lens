# Design Lens

**An AI accessibility inspector for people who aren't accessibility experts.**

Point your camera at a menu, a sign, a poster or a screen. Design Lens measures the colour contrast and text size against WCAG guidelines, then explains what's wrong in plain language and tells you how to fix it.

Built for Phase 4 of the Mobile Application Development project.

| | |
|---|---|
| **Platform** | Android (Expo Go or emulator), plus a browser build for development |
| **Mobile** | Expo SDK 54 · Expo Router · React Native · TypeScript · NativeWind |
| **Backend** | Node · Express · TypeScript · sharp |
| **Auth & data** | Firebase Authentication · Cloud Firestore |
| **AI** | NVIDIA NIM — OCR + Llama 3.2 Vision |

---

## Quick start

**No API keys required.** Clone and run — every screen works.

```bash
git clone <this-repo>
cd <this-repo>
```

**Terminal 1 — the analysis API**

```bash
cd apps/api
npm install
npm run dev            # http://localhost:3001
```

Wait for `Design Lens API listening on http://0.0.0.0:3001`.

**Terminal 2 — the mobile app**

```bash
cd apps/mobile
npm install
npx expo start
```

Press **`a`** for an Android emulator, or scan the QR code with **Expo Go** on a phone.

**Sign up** with any email and a password of at least 8 characters. Accounts, history and settings are live against the project's Firebase backend.

### Testing on a physical phone

The app finds your computer's LAN address automatically from the Expo dev server, so this normally just works. It needs:

- Phone and computer on the **same Wi-Fi network**
- The API listening on `0.0.0.0:3001` (the default)
- Expo restarted after switching networks, so it picks up the new IP

If Windows Firewall blocks the connection, allow the port once from an **Administrator** PowerShell:

```powershell
New-NetFirewallRule -DisplayName "Design Lens API" -Direction Inbound -LocalPort 3001 -Protocol TCP -Action Allow
```

---

## What works without an API key

| Feature | Status |
|---|---|
| Sign up, sign in, sign out, password reset | Live |
| Scan history, synced per account | Live |
| Settings, contrast standard, navigation | Live |
| Camera capture and gallery upload | Live |
| WCAG contrast and text-size scoring | Live |
| **Reading text out of your image** | **Sample data** |

Without an NVIDIA key the server can't read text from a photo, so it substitutes built-in sample regions and scores those. The Report labels this with a **"Demo data"** banner — the app isn't broken, it just isn't reading your specific image.

### Enabling live analysis

Get a free key at <https://build.nvidia.com/settings/api-keys>, then:

```bash
cd apps/api
cp .env.example .env.local
# paste the key into NVIDIA_EXPLAINER_API_KEY
npm run dev
```

`GET /health` reports `"mode": "live"` or `"demo"`.

---

## Screens

| Screen | Purpose |
|---|---|
| Sign In / Sign Up | Email and password, with password reset |
| Scan | Live viewfinder, gallery picker, last-scan shortcut |
| Permissions | Explains why the camera is needed; handles permanent denial |
| Capture Confirm | Retake or continue |
| Analyzing | Progress while the pipeline runs |
| Report | Scores, issue list, save and share |
| Issue Detail | One issue with a highlighted region, evidence and a copyable fix |
| History | Saved scans, multi-select, delete |
| Share / Export | Text summary via the system share sheet or clipboard |
| Settings | Account, contrast standard (AA/AAA), preferences |

---

## How the analysis works

```
image ─► text regions ─► local measurement ─► AI explainer ─► Report
        (OCR / vision)   (contrast + size)    (plain language)
```

1. **Text regions** — an NVIDIA OCR model locates text, falling back to Llama Vision, falling back to sample data.
2. **Local measurement** — contrast ratios are computed from real sRGB relative-luminance mathematics on the cropped regions, and text size from each region's height relative to the image.
3. **AI explainer** — a vision model receives the image *plus those measurements as fixed evidence*. It rewrites each finding in plain language and reports up to four additional problems in categories measurement cannot detect: layout structure and missing alt text.
4. **Report** — returned with a thumbnail. The full-size image is discarded server-side and never stored.

### What the model may and may not change

The measurements are authoritative. `mergeExplainerOutput` treats model output as untrusted input:

| Allowed | Rejected |
|---|---|
| Reword a title, explanation or suggestion | Change a contrast ratio, region or severity |
| Add `layout` issues | Invent `contrast` or `textSize` issues |
| Add `altText` issues | Any unrecognised category or malformed entry |

If the explainer fails, times out, or returns unreadable output, the measured findings ship anyway and the Report is flagged as **partial**. This behaviour is covered by 16 unit tests, including deliberately hostile model responses.

---

## Development

```bash
npm run check       # typecheck + lint + tests, both packages
npm test            # 40 unit tests (23 API, 17 mobile)
npm run lint        # ESLint
npm run typecheck   # TypeScript, strict mode
```

Per package: `npm run format` (Prettier), `npm run test:watch` (Vitest).

### Project layout

```
apps/api        Express analysis API — owns every NVIDIA call
apps/mobile     Expo Router application
firestore.rules Database access control
docs/           NVIDIA model and API key guide
```

Design documents from earlier phases: `CONTEXT.md` (domain language),
`architecture-and-requirements.md`, `ui-flow-and-architecture.md`.

### API reference

| Route | Auth | Purpose |
|---|---|---|
| `GET /health` | — | Service status and mode |
| `POST /analyze` | Bearer | Analyze an image, return a Report |
| `GET /reports/:id` | Bearer | Re-read a recent Report from cache |

`POST /analyze` takes multipart `image`, plus `source=camera\|upload` and `contrastStandard=AA\|AAA`.

---

## Configuration and secrets

Two files per package, so a clone runs immediately without a secret ever being committed.

| File | Committed | Contents |
|---|---|---|
| `apps/api/.env` | Yes | Port, Firebase **project ID**, model names, WCAG thresholds |
| `apps/api/.env.local` | **No** | NVIDIA API key, Firebase service-account key |
| `apps/mobile/.env` | Yes | Firebase web config, API port |
| `apps/mobile/.env.local` | **No** | Local overrides |

**Why is the Firebase web config committed?** Because it isn't a secret. Google ships those values inside the JavaScript bundle of every Firebase web app — they identify the project, they don't grant access to it. Access is controlled by [`firestore.rules`](./firestore.rules), which restricts every saved scan to the account that created it.

**Why doesn't the API need a service-account key?** `verifyIdToken` validates a token's signature against Google's *public* certificates and checks its claims against the project ID. Service-account credentials are only needed for privileged Admin SDK operations, which this API never performs.

Deploy the security rules with:

```bash
firebase deploy --only firestore:rules
```

---

## Privacy

Images are sent to the analysis API, processed in memory, and discarded — the full-size image is never written to disk or to any database. Only a small thumbnail (a few kilobytes) is stored with the report so History has something to display. Every saved scan is readable only by the account that created it.

---

## Limitations

Design Lens gives guidance from a single image; it is not a full WCAG audit.

- Text size is measured relative to the image, not in true points, so framing affects the result.
- Contrast is measured on detected text regions — text the OCR misses is not scored.
- Layout and alt-text findings come from a vision model and should be treated as suggestions.
