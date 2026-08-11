# AccessLens

Cross-platform AI accessibility inspector (Expo + Node). Capture or upload an image → NVIDIA OCR → local WCAG contrast / text-size signals → NVIDIA vision explainer → Report.

## Monorepo

- `apps/api` — Express analysis API (owns all NVIDIA calls)
- `apps/mobile` — Expo Router app (Android + web)
- `CONTEXT.md` — domain language
- `architecture-and-requirements.md` / `ui-flow-and-architecture.md` — product specs

## Setup

### 1. API

```bash
cd apps/api
cp .env.example .env
# Optional for now: put your key from https://build.nvidia.com/settings into NVIDIA_API_KEY
# Without a key the API runs in **demo mode** (fake OCR + local scoring) so you can build UI.
npm install
npm run dev
```

API listens on `http://0.0.0.0:3001` (`POST /analyze`, `GET /health`, `GET /reports/:id` short-lived cache).

`GET /health` reports `"mode": "demo"` or `"live"` depending on whether `NVIDIA_API_KEY` is set.

### 2. Mobile

```bash
cd apps/mobile
cp .env.example .env
# On a physical device, set EXPO_PUBLIC_API_URL to your computer's LAN IP, e.g. http://192.168.1.10:3001
npm install
npx expo start
```

## Pipeline (locked decisions)

1. `POST /analyze` with multipart `image` + `source=camera|upload`
2. **Llama vision** extracts text + approximate boxes
3. Local WCAG contrast on crops + relative text-size heuristic
4. **Llama vision** explains issues (image + evidence; contrast scores authoritative)
5. Sync full Report JSON; image discarded server-side; client keeps local URI
6. Explainer failure → partial report; text-extraction failure → error

One key: `NVIDIA_EXPLAINER_API_KEY` (no separate OCR NIM).

## Env knobs (`apps/api/.env`)

| Variable | Purpose |
|----------|---------|
| `NVIDIA_API_KEY` | build.nvidia.com API key |
| `NVIDIA_OCR_URL` | Hosted OCR infer URL |
| `NVIDIA_EXPLAINER_MODEL` | Vision/chat model id |
| `TEXT_SIZE_RATIO_THRESHOLD` | Relative height flag (default `0.035`) |
| `CONTRAST_AA_NORMAL` | WCAG AA threshold (default `4.5`) |

## Which models & how to get keys

See **[docs/nvidia-models-and-api-keys.md](./docs/nvidia-models-and-api-keys.md)** for the recommended OCR + vision models, free API key steps, fallbacks, and curl smoke tests.
