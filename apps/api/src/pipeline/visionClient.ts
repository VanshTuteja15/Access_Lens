import sharp from "sharp";
import { getNvidiaApiKey } from "../nvidiaKeys.js";

/** Downscale + re-encode so requests stay well inside the model's limits. */
export async function prepareImage(
  buffer: Buffer,
  maxEdge = Number(process.env.LLAMA_MAX_IMAGE_EDGE ?? 1024),
): Promise<Buffer> {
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

export async function imageDataUrl(buffer: Buffer): Promise<string> {
  const prepared = await prepareImage(buffer);
  return `data:image/jpeg;base64,${prepared.toString("base64")}`;
}

export function isVisionConfigured(): boolean {
  return Boolean(getNvidiaApiKey());
}

interface VisionRequest {
  prompt: string;
  dataUrl: string;
  maxTokens?: number;
  temperature?: number;
  /** Shows up in logs so the two call sites are distinguishable. */
  label: string;
}

/**
 * One round-trip to the NVIDIA hosted vision chat endpoint.
 *
 * Shared by the OCR fallback and the explainer so the auth header, timeout,
 * model selection and abort handling exist in exactly one place.
 */
export async function askVision({
  prompt,
  dataUrl,
  maxTokens = 1200,
  temperature = 0,
  label,
}: VisionRequest): Promise<string> {
  const apiKey = getNvidiaApiKey();
  if (!apiKey) throw new Error("No NVIDIA API key configured.");

  const chatUrl =
    process.env.NVIDIA_CHAT_URL ??
    "https://integrate.api.nvidia.com/v1/chat/completions";
  const model =
    process.env.NVIDIA_EXPLAINER_MODEL ?? "meta/llama-3.2-11b-vision-instruct";

  const timeoutMs = Number(process.env.LLAMA_TIMEOUT_MS ?? 60_000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  console.log(`[Design Lens] vision:${label} → ${model}`);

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
        temperature,
        max_tokens: maxTokens,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Vision call failed (${response.status}): ${body.slice(0, 300)}`,
      );
    }

    const json = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return json.choices?.[0]?.message?.content ?? "";
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        `Vision call timed out after ${timeoutMs}ms. Try a smaller image or raise LLAMA_TIMEOUT_MS.`,
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Pull the first JSON value out of a model response.
 *
 * Instruction-tuned models routinely wrap JSON in prose or ```json fences
 * despite being told not to, so the raw string is never safe to JSON.parse
 * directly.
 */
export function extractJson<T>(content: string): T | null {
  const cleaned = content
    .replace(/```json/gi, "```")
    .replace(/```/g, "")
    .trim();

  const direct = tryParse<T>(cleaned);
  if (direct !== null) return direct;

  // Fall back to the outermost {...} or [...] span in the response.
  for (const [open, close] of [
    ["{", "}"],
    ["[", "]"],
  ] as const) {
    const start = cleaned.indexOf(open);
    const end = cleaned.lastIndexOf(close);
    if (start !== -1 && end > start) {
      const parsed = tryParse<T>(cleaned.slice(start, end + 1));
      if (parsed !== null) return parsed;
    }
  }

  return null;
}

function tryParse<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
