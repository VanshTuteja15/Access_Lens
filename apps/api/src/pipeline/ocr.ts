import sharp from "sharp";
import { getNvidiaApiKey, isOcrKeyConfigured } from "../nvidiaKeys.js";
import type { OcrDetection, Region } from "../types/report.js";

export interface TextExtractionResult {
  detections: OcrDetection[];
  extraIssues: [];
  source: "ocr-nim" | "llama-vision" | "demo";
}

const DEFAULT_OCR_URLS = [
  "https://ai.api.nvidia.com/v1/cv/nvidia/nemotron-ocr-v1",
  "https://ai.api.nvidia.com/v1/cv/nvidia/nemotron-ocr-v1/v1/infer",
  "https://ai.api.nvidia.com/v1/cv/nvidia/nemotron-ocr-v2",
  "https://ai.api.nvidia.com/v1/cv/nvidia/nemotron-ocr-v2/v1/infer",
  "https://ai.api.nvidia.com/v1/cv/baidu/paddleocr",
];

/** Placeholder detections so UI works before a key is set. */
export function demoOcrDetections(): OcrDetection[] {
  return [
    {
      text: "Welcome — Low Contrast Sample",
      confidence: 0.9,
      region: { x: 0.08, y: 0.12, w: 0.7, h: 0.08 },
    },
    {
      text: "Tiny caption text may be hard to read",
      confidence: 0.85,
      region: { x: 0.1, y: 0.28, w: 0.55, h: 0.025 },
    },
    {
      text: "Primary action",
      confidence: 0.92,
      region: { x: 0.15, y: 0.55, w: 0.4, h: 0.06 },
    },
  ];
}

/**
 * Text + boxes for local contrast/text-size.
 * Prefer a dedicated OCR NIM; fall back to Llama vision.
 */
export async function extractTextRegions(
  imageBuffer: Buffer,
  mimeType: string,
  imageWidth: number,
  imageHeight: number,
): Promise<TextExtractionResult> {
  if (!isOcrKeyConfigured()) {
    console.warn(
      "[AccessLens] No NVIDIA key — using demo text regions. Set NVIDIA_EXPLAINER_API_KEY.",
    );
    return {
      detections: demoOcrDetections(),
      extraIssues: [],
      source: "demo",
    };
  }

  const ocrError = await tryNemotronOcr(imageBuffer, mimeType, imageWidth, imageHeight);
  if (ocrError.detections.length > 0) {
    return { ...ocrError, extraIssues: [], source: "ocr-nim" };
  }

  console.warn(
    `[AccessLens] OCR NIM empty/unavailable (${ocrError.note ?? "no detections"}) — trying Llama vision…`,
  );

  const llama = await runLlamaTextExtraction(imageBuffer);
  if (llama.detections.length > 0) {
    return { ...llama, source: "llama-vision" };
  }

  throw new Error(
    "No text regions found. Dedicated OCR NIM returned nothing and Llama did not return parseable text boxes. " +
      "Try a clearer photo with visible UI text, or set NVIDIA_OCR_URL to a working hosted OCR endpoint from build.nvidia.com.",
  );
}

/** @deprecated */
export async function runLlamaScan(
  imageBuffer: Buffer,
  mimeType: string,
): Promise<{ detections: OcrDetection[]; extraIssues: [] }> {
  const r = await extractTextRegions(imageBuffer, mimeType, 1, 1);
  return { detections: r.detections, extraIssues: [] };
}

/** @deprecated */
export async function runOcr(
  imageBuffer: Buffer,
  mimeType: string,
  w: number,
  h: number,
): Promise<OcrDetection[]> {
  const r = await extractTextRegions(imageBuffer, mimeType, w, h);
  return r.detections;
}

async function tryNemotronOcr(
  imageBuffer: Buffer,
  mimeType: string,
  imageWidth: number,
  imageHeight: number,
): Promise<{ detections: OcrDetection[]; note?: string }> {
  const apiKey = getNvidiaApiKey();
  if (!apiKey) return { detections: [], note: "no key" };

  const prepared = await prepareImage(imageBuffer, 1600);
  const dataUrl = `data:image/jpeg;base64,${prepared.toString("base64")}`;

  const custom = process.env.NVIDIA_OCR_URL?.trim();
  const urls = custom
    ? [custom, ...DEFAULT_OCR_URLS.filter((u) => u !== custom)]
    : DEFAULT_OCR_URLS;

  const notes: string[] = [];

  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45_000);
      console.log(`[AccessLens] OCR NIM → ${url}`);
      const response = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          input: [{ type: "image_url", url: dataUrl }],
          merge_levels: ["word"],
        }),
      });
      clearTimeout(timer);

      const bodyText = await response.text();
      if (!response.ok) {
        notes.push(`${url} → ${response.status}`);
        continue;
      }

      let json: unknown;
      try {
        json = JSON.parse(bodyText);
      } catch {
        notes.push(`${url} → non-JSON`);
        continue;
      }

      const detections = parseOcrNimResponse(json, imageWidth, imageHeight);
      if (detections.length > 0) {
        console.log(`[AccessLens] OCR NIM ok — ${detections.length} texts`);
        return { detections };
      }
      notes.push(`${url} → 0 detections`);
      console.warn(
        `[AccessLens] OCR response sample: ${bodyText.slice(0, 280).replace(/\s+/g, " ")}`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      notes.push(`${url} → ${msg}`);
    }
  }

  return { detections: [], note: notes.join("; ") };
}

async function runLlamaTextExtraction(
  imageBuffer: Buffer,
): Promise<{ detections: OcrDetection[]; extraIssues: [] }> {
  const apiKey = getNvidiaApiKey();
  if (!apiKey) return { detections: [], extraIssues: [] };

  const chatUrl =
    process.env.NVIDIA_CHAT_URL ??
    "https://integrate.api.nvidia.com/v1/chat/completions";
  const model =
    process.env.NVIDIA_EXPLAINER_MODEL ??
    "meta/llama-3.2-11b-vision-instruct";

  const prepared = await prepareImage(
    imageBuffer,
    Number(process.env.LLAMA_MAX_IMAGE_EDGE ?? 1024),
  );
  const dataUrl = `data:image/jpeg;base64,${prepared.toString("base64")}`;

  const timeoutMs = Number(process.env.LLAMA_TIMEOUT_MS ?? 60_000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  console.log(
    `[AccessLens] Llama text extract (${model}), jpeg=${prepared.length}B…`,
  );

  try {
    const response = await fetch(chatUrl, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 1200,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text:
                  "Find every readable text in this image. Reply with ONLY a JSON array (no markdown):\n" +
                  '[{"text":"...", "x":0.0, "y":0.0, "w":0.2, "h":0.05}]\n' +
                  "x,y,w,h are fractions of image width/height (0–1). Approximate boxes are fine.",
              },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Llama failed (${response.status}): ${body.slice(0, 300)}`);
    }

    const json = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content ?? "";
    const detections = parseLlamaDetections(content);

    if (detections.length === 0) {
      console.warn(
        `[AccessLens] Llama raw (unparsed): ${content.slice(0, 400).replace(/\s+/g, " ")}`,
      );
    } else {
      console.log(`[AccessLens] Llama text ok — ${detections.length} texts`);
    }

    return { detections, extraIssues: [] };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        `Llama timed out after ${timeoutMs / 1000}s while extracting text.`,
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function prepareImage(buffer: Buffer, maxEdge: number): Promise<Buffer> {
  return sharp(buffer)
    .rotate()
    .resize({
      width: maxEdge,
      height: maxEdge,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 75 })
    .toBuffer();
}

function parseOcrNimResponse(
  json: unknown,
  imageWidth: number,
  imageHeight: number,
): OcrDetection[] {
  const found: OcrDetection[] = [];
  const visit = (node: unknown, depth: number) => {
    if (depth > 12 || node == null) return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item, depth + 1);
      return;
    }
    if (typeof node !== "object") return;
    const obj = node as Record<string, unknown>;

    const text = pickText(obj);
    const region = pickRegion(obj, imageWidth, imageHeight);
    if (text && region) {
      found.push({
        text,
        confidence: typeof obj.confidence === "number" ? obj.confidence : 0.85,
        region,
      });
    }

    for (const v of Object.values(obj)) visit(v, depth + 1);
  };
  visit(json, 0);

  // Dedupe identical text+region
  const seen = new Set<string>();
  return found.filter((d) => {
    const key = `${d.text}|${d.region.x.toFixed(3)}|${d.region.y.toFixed(3)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function parseLlamaDetections(content: string): OcrDetection[] {
  const cleaned = content
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  // Prefer array payload
  const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try {
      const arr = JSON.parse(arrayMatch[0]) as unknown[];
      const out: OcrDetection[] = [];
      for (const item of arr) {
        if (!item || typeof item !== "object") continue;
        const obj = item as Record<string, unknown>;
        const text = pickText(obj);
        const region =
          pickRegion(obj, 1, 1) ??
          (typeof obj.x === "number"
            ? {
                x: clamp01(Number(obj.x)),
                y: clamp01(Number(obj.y)),
                w: clamp01(Number(obj.w ?? obj.width ?? 0.2)),
                h: clamp01(Number(obj.h ?? obj.height ?? 0.05)),
              }
            : null);
        if (!text) continue;
        out.push({
          text,
          confidence: 0.8,
          region: region ?? stackedRegion(out.length),
        });
      }
      if (out.length) return out;
    } catch {
      // fall through
    }
  }

  // Object with detections / texts
  const objMatch = cleaned.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try {
      const data = JSON.parse(objMatch[0]) as Record<string, unknown>;
      const list =
        (data.detections as unknown[]) ||
        (data.texts as unknown[]) ||
        (data.items as unknown[]) ||
        [];
      if (Array.isArray(list) && list.length) {
        return parseLlamaDetections(JSON.stringify(list));
      }
    } catch {
      // fall through
    }
  }

  // Last resort: quoted strings as lines
  const quotes = [...cleaned.matchAll(/"([^"\n]{2,80})"/g)].map((m) => m[1]);
  const unique = [...new Set(quotes)].filter(
    (t) =>
      !["text", "x", "y", "w", "h", "detections", "region", "confidence"].includes(
        t,
      ),
  );
  if (unique.length >= 1) {
    return unique.slice(0, 24).map((text, i) => ({
      text,
      confidence: 0.55,
      region: stackedRegion(i),
    }));
  }

  return [];
}

function stackedRegion(index: number): Region {
  const h = 0.06;
  const gap = 0.02;
  const y = Math.min(0.9, 0.08 + index * (h + gap));
  return { x: 0.08, y, w: 0.84, h };
}

function pickText(obj: Record<string, unknown>): string | null {
  for (const key of ["text", "label", "content", "transcript", "value"]) {
    const v = obj[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return null;
}

function pickRegion(
  obj: Record<string, unknown>,
  imageWidth: number,
  imageHeight: number,
): Region | null {
  if (obj.region && typeof obj.region === "object") {
    const r = obj.region as Record<string, unknown>;
    if (typeof r.x === "number") {
      return normalizeBox(r.x, r.y, r.w ?? r.width, r.h ?? r.height, 1, 1);
    }
  }

  for (const key of ["bbox", "box", "bounding_box", "boundingBox"]) {
    const v = obj[key];
    if (Array.isArray(v) && v.length >= 4) {
      const [a, b, c, d] = v.map(Number);
      // [x1,y1,x2,y2] vs [x,y,w,h]
      if (c > 1 || d > 1 || a > 1 || b > 1) {
        // pixel coords
        const x1 = a;
        const y1 = b;
        const x2 = c > a && d > b && c > 1 ? c : a + c;
        const y2 = c > a && d > b && d > 1 ? d : b + d;
        return normalizeBox(
          x1,
          y1,
          x2 - x1,
          y2 - y1,
          imageWidth || 1,
          imageHeight || 1,
        );
      }
      return normalizeBox(a, b, c, d, 1, 1);
    }
    if (v && typeof v === "object") {
      const r = v as Record<string, unknown>;
      if ("x1" in r || "left" in r) {
        const x1 = Number(r.x1 ?? r.left ?? 0);
        const y1 = Number(r.y1 ?? r.top ?? 0);
        const x2 = Number(r.x2 ?? r.right ?? x1 + Number(r.width ?? 0));
        const y2 = Number(r.y2 ?? r.bottom ?? y1 + Number(r.height ?? 0));
        const looksPixels = x2 > 1 || y2 > 1;
        return normalizeBox(
          x1,
          y1,
          x2 - x1,
          y2 - y1,
          looksPixels ? imageWidth || 1 : 1,
          looksPixels ? imageHeight || 1 : 1,
        );
      }
    }
  }

  if (typeof obj.x === "number" && typeof obj.y === "number") {
    return normalizeBox(
      obj.x,
      obj.y,
      obj.w ?? obj.width ?? 0.2,
      obj.h ?? obj.height ?? 0.05,
      1,
      1,
    );
  }

  return null;
}

function normalizeBox(
  x: unknown,
  y: unknown,
  w: unknown,
  h: unknown,
  basisW: number,
  basisH: number,
): Region | null {
  let nx = Number(x);
  let ny = Number(y);
  let nw = Number(w);
  let nh = Number(h);
  if ([nx, ny, nw, nh].some((n) => Number.isNaN(n))) return null;

  if (basisW > 1 || basisH > 1) {
    nx /= basisW;
    nw /= basisW;
    ny /= basisH;
    nh /= basisH;
  }

  const region = {
    x: clamp01(nx),
    y: clamp01(ny),
    w: clamp01(nw),
    h: clamp01(nh),
  };
  if (region.w <= 0 || region.h <= 0) return null;
  return region;
}

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(1, n));
}
