# AccessLens — NVIDIA models & API keys

This guide covers **which models AccessLens uses**, **why**, **how to get a free API key**, and **how to wire them into `apps/api`**.

AccessLens does **not** call NVIDIA from the Expo app. Only the Node API (`apps/api`) holds the key and talks to NVIDIA.

---

## What you need (one Llama key)

| Role in AccessLens | Env variable | Default | Notes |
|--------------------|--------------|---------|-------|
| **Text extraction + explanations** | `NVIDIA_EXPLAINER_API_KEY` + `NVIDIA_EXPLAINER_MODEL` | `meta/llama-3.2-11b-vision-instruct` | One vision call; contrast/size stay local |
| **Contrast / text-size scores** | (none) | local WCAG math on boxes | No NVIDIA |

> No separate OCR NIM key. Llama vision reads the image for text regions; Node still computes contrast ratios locally from those boxes.

Local **contrast** and **text-size** scoring run in Node (no NVIDIA model).

```
Image
  → NVIDIA OCR
  → local WCAG contrast + relative text-size
  → NVIDIA vision explainer (image + evidence JSON)
  → Report
```

---

## 1. Get a free NVIDIA API key

You get **one** personal key that works across the hosted catalog (OCR + chat/vision).

### Steps

1. Open **[https://build.nvidia.com](https://build.nvidia.com)** and sign in / create an account  
   (NVIDIA Developer Program — free, no credit card for the trial tier).
2. Generate a key (either path works):
   - **[https://build.nvidia.com/settings/api-keys](https://build.nvidia.com/settings/api-keys)** → **Generate API Key**, or  
   - Open any model page → **Get API Key** / **Generate API Key**.
3. Copy the key. It looks like: `nvapi-……………………`  
   **Save it immediately** — NVIDIA often shows the full secret only once.
4. Put it only in the API env file (never in the mobile app, never commit it):

```bash
cd apps/api
cp .env.example .env
```

Edit `.env`:

```env
NVIDIA_API_KEY=nvapi-paste-your-real-key-here
```

### Free tier expectations

- Fine for **school / prototyping**.
- **Rate limits** and credit caps apply; if the explainer fails, AccessLens returns a **partial Report** (measured issues still show).
- Production / heavy public traffic needs a licensed path (NVIDIA AI Enterprise), not the free trial key.

### Security

| Do | Don’t |
|----|--------|
| Keep the key in `apps/api/.env` | Put `NVIDIA_API_KEY` in Expo / `EXPO_PUBLIC_*` |
| Add `.env` to gitignore (already done) | Commit keys or paste them in chat/PRs |
| Rotate the key if it leaks | Share one key in a public Discord |

---

## 2. Model A — OCR (required)

### Recommended: **NVIDIA Nemotron OCR v1**

| | |
|--|--|
| **Catalog** | [build.nvidia.com/nvidia/nemotron-ocr-v1](https://build.nvidia.com/nvidia/nemotron-ocr-v1) |
| **Why** | Built for real-world image text extraction with layout/structure; matches our need for **text + bounding boxes** for local contrast crops |
| **Env** | `NVIDIA_OCR_URL` |

**Default URL in this repo:**

```env
NVIDIA_OCR_URL=https://ai.api.nvidia.com/v1/cv/nvidia/nemotron-ocr-v1/v1/infer
```

Hosted CV NIMs often use `https://ai.api.nvidia.com/v1/cv/...` (not the chat base URL).

### How to confirm the URL on the catalog page

1. Open the model page above.
2. Use **Experience** / **API** examples — copy the **invoke / infer** URL they show.
3. If the example ends at the model root (no `/v1/infer`), append `/v1/infer` so it matches what AccessLens posts to.
4. Paste into `NVIDIA_OCR_URL`.

### Fallback OCR options

If v1 is unavailable or rate-limited on your account, try (same key, change URL only):

| Model | Typical hosted root | Notes |
|-------|---------------------|--------|
| **nemotron-ocr-v2** | `https://ai.api.nvidia.com/v1/cv/nvidia/nemotron-ocr-v2` | Newer OCR; confirm path + `/v1/infer` on the catalog page |
| **nemoretriever-ocr** / **nemoretriever-ocr-v1** | See [OCR filter on catalog](https://build.nvidia.com/models?label=Optical+Character+Recognition) | Same infer-style API family |

OCR API body shape (what our code sends):

```json
{
  "input": [
    {
      "type": "image_url",
      "url": "data:image/jpeg;base64,..."
    }
  ],
  "merge_levels": ["word"]
}
```

If OCR fails entirely, `/analyze` **fails the Scan** (by design — no solid evidence without text boxes).

### Optional: smoke-test OCR with curl

```bash
# From a machine with your key set
export NVIDIA_API_KEY=nvapi-...
# Use a small PNG/JPG as base64 DATA_URL
curl -X POST "$NVIDIA_OCR_URL" \
  -H "Authorization: Bearer $NVIDIA_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"input\":[{\"type\":\"image_url\",\"url\":\"DATA_URL\"}],\"merge_levels\":[\"word\"]}"
```

You should get JSON with text detections (exact field names vary; our parser walks the tree for `text` + bbox-like fields).

---

## 3. Model B — Explainer / vision LLM (required for full suggestions)

### Recommended default: **Meta Llama 3.2 11B Vision Instruct**

| | |
|--|--|
| **Catalog** | [build.nvidia.com/meta/llama-3.2-11b-vision-instruct](https://build.nvidia.com/meta/llama-3.2-11b-vision-instruct) |
| **Why** | Fast multimodal model on free tier. **90B often hangs / times out** on NVIDIA’s hosted endpoint |
| **Env** | `NVIDIA_EXPLAINER_MODEL` + `NVIDIA_CHAT_URL` |

```env
NVIDIA_CHAT_URL=https://integrate.api.nvidia.com/v1/chat/completions
NVIDIA_EXPLAINER_MODEL=meta/llama-3.2-11b-vision-instruct
```

Chat/vision models use the **OpenAI-compatible** endpoint:

- Base: `https://integrate.api.nvidia.com/v1`
- Path we call: `/chat/completions`
- Header: `Authorization: Bearer $NVIDIA_API_KEY`

### Strong alternative (often lighter / faster on free tier)

| Model id | Catalog | When to use |
|----------|---------|-------------|
| `nvidia/llama-3.1-nemotron-nano-vl-8b-v1` | [llama-3.1-nemotron-nano-vl-8b-v1](https://build.nvidia.com/nvidia/llama-3.1-nemotron-nano-vl-8b-v1) | Prefer if 90B is slow, rate-limited, or missing on your account. Still multimodal. |

```env
NVIDIA_EXPLAINER_MODEL=nvidia/llama-3.1-nemotron-nano-vl-8b-v1
```

### How to pick any vision model from the catalog

1. Open [build.nvidia.com](https://build.nvidia.com) → Models.
2. Filter for **vision** / **image** / **VLM**.
3. Open the model → copy the **`model` string** from the sample request (e.g. `meta/llama-3.2-90b-vision-instruct`).
4. Confirm the sample uses `https://integrate.api.nvidia.com/v1/chat/completions` and accepts an `image_url` content part.
5. Set `NVIDIA_EXPLAINER_MODEL` to that exact string.

### What the explainer must support

- **Image input** (chat message content with `image_url` + our photo as data URL).
- **Text input** (Evidence JSON: OCR sample, contrast fails, text-size fails).
- Ideally **JSON-ish** replies we can parse into issues.

AccessLens instructs the model that **measured contrast ratios are authoritative** — it should explain them, not invent different numbers. Layout and alt-text issues are model-only.

If the explainer call fails (quota, timeout, bad JSON), AccessLens still returns a **Partial Report** with local contrast/text-size issues.

### Optional: smoke-test chat/vision with curl

```bash
export NVIDIA_API_KEY=nvapi-...
curl https://integrate.api.nvidia.com/v1/chat/completions \
  -H "Authorization: Bearer $NVIDIA_API_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"model\": \"meta/llama-3.2-11b-vision-instruct\",
    \"messages\": [{\"role\":\"user\",\"content\":\"Say hello in one sentence.\"}],
    \"max_tokens\": 64
  }"
```

Then retry with an `image_url` block once text works.

---

## 4. Wire everything into AccessLens

### `apps/api/.env` (complete example)

```env
PORT=3001
NVIDIA_API_KEY=nvapi-your-key-here

# OCR
NVIDIA_OCR_URL=https://ai.api.nvidia.com/v1/cv/nvidia/nemotron-ocr-v1/v1/infer

# Explainer
NVIDIA_CHAT_URL=https://integrate.api.nvidia.com/v1/chat/completions
NVIDIA_EXPLAINER_MODEL=meta/llama-3.2-11b-vision-instruct

# Local heuristics (not NVIDIA)
TEXT_SIZE_RATIO_THRESHOLD=0.035
CONTRAST_AA_NORMAL=4.5
CONTRAST_AA_LARGE=3.0
```

### Run

```bash
# Terminal 1
cd apps/api
npm run dev

# Terminal 2 — health check
curl http://localhost:3001/health
```

### Mobile points at your API (not NVIDIA)

```bash
cd apps/mobile
cp .env.example .env
```

```env
# Emulator / web on same machine:
EXPO_PUBLIC_API_URL=http://localhost:3001

# Physical phone on same Wi‑Fi — use your PC's LAN IP:
# EXPO_PUBLIC_API_URL=http://192.168.x.x:3001
```

---

## 5. Recommended “starter pack” vs “if something breaks”

### Starter pack (use this first)

1. One key from [API keys settings](https://build.nvidia.com/settings/api-keys).
2. OCR: **nemotron-ocr-v1** via `NVIDIA_OCR_URL` default.
3. Explainer: **meta/llama-3.2-11b-vision-instruct**.

### If OCR 404s or returns empty

1. Open the OCR model page → copy the **exact** hosted invoke URL from NVIDIA’s sample.
2. Try **nemotron-ocr-v2** or another OCR NIM from the [OCR catalog filter](https://build.nvidia.com/models?label=Optical+Character+Recognition).
3. Check that the image is PNG/JPEG and under ~8 MB (API multer limit).

### If explainer is slow / 429 / model not found

1. Stay on `meta/llama-3.2-11b-vision-instruct` (default) — avoid 90B on free tier.
2. Or switch to `nvidia/llama-3.1-nemotron-nano-vl-8b-v1`.
3. Rely on **Partial Report** / demo detections when the key is missing.

### What you should *not* use for these roles

| Avoid for… | Why |
|------------|-----|
| Text-only LLMs as the only “vision” step | Can’t see layout / screenshots for alt-text & layout issues |
| Calling NVIDIA from Expo with a public key | Key theft + quota burn |
| Expecting OCR to return WCAG contrast | Contrast is **local math** in our pipeline |

---

## 6. Quick checklist

- [ ] NVIDIA account at [build.nvidia.com](https://build.nvidia.com)
- [ ] API key created at [settings/api-keys](https://build.nvidia.com/settings/api-keys)
- [ ] `apps/api/.env` has `NVIDIA_API_KEY`
- [ ] OCR URL matches the catalog sample for your chosen OCR model
- [ ] Explainer model id matches a **vision** chat model on `integrate.api.nvidia.com`
- [ ] `curl` health → `POST /analyze` with a test image works
- [ ] Mobile `EXPO_PUBLIC_API_URL` points at your API (LAN IP on device)

---

## Links

| Resource | URL |
|----------|-----|
| NVIDIA API catalog | https://build.nvidia.com |
| API keys | https://build.nvidia.com/settings/api-keys |
| Nemotron OCR v1 | https://build.nvidia.com/nvidia/nemotron-ocr-v1 |
| Llama 3.2 90B Vision | https://build.nvidia.com/meta/llama-3.2-90b-vision-instruct |
| Nemotron Nano VL (alt) | https://build.nvidia.com/nvidia/llama-3.1-nemotron-nano-vl-8b-v1 |
| OCR models filter | https://build.nvidia.com/models?label=Optical+Character+Recognition |
| Image OCR API docs | https://docs.nvidia.com/nim/ingestion/image-ocr/latest/api-reference.html |
| AccessLens env template | `apps/api/.env.example` |
| Domain language | `CONTEXT.md` |
