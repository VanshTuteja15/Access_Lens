import Constants from "expo-constants";
import { Platform } from "react-native";
import type { Report } from "./types";

const API_PORT = Number(process.env.EXPO_PUBLIC_API_PORT ?? 3001) || 3001;

/**
 * Derive the PC's LAN host from Expo Metro (tracks Wi‑Fi / IP changes).
 * hostUri / debuggerHost look like "192.168.0.91:8081".
 */
function metroHost(): string | null {
  const candidates = [
    Constants.expoConfig?.hostUri,
    Constants.expoGoConfig?.debuggerHost,
    // Legacy manifests
    (Constants as { manifest?: { debuggerHost?: string } }).manifest
      ?.debuggerHost,
    (
      Constants as {
        manifest2?: { extra?: { expoClient?: { hostUri?: string } } };
      }
    ).manifest2?.extra?.expoClient?.hostUri,
  ];

  for (const raw of candidates) {
    if (!raw || typeof raw !== "string") continue;
    const host = raw.split(":")[0]?.trim();
    if (host && !/^(localhost|127\.0\.0\.1)$/i.test(host)) return host;
  }
  return null;
}

/** Web → localhost; phone → Metro host:3001 (adaptive). Optional env overrides. */
function resolveApiUrl(): string {
  const override = process.env.EXPO_PUBLIC_LAN_API_URL?.trim();
  if (override) return override.replace(/\/$/, "");

  if (Platform.OS === "web") {
    return (
      process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, "") ||
      `http://localhost:${API_PORT}`
    );
  }

  const host = metroHost();
  if (host) return `http://${host}:${API_PORT}`;

  const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, "");
  if (configured && !/localhost|127\.0\.0\.1/i.test(configured)) {
    return configured;
  }

  // Last resort — usually wrong on a physical device
  return `http://localhost:${API_PORT}`;
}

/** Resolve on each call so a Metro reload after Wi‑Fi change picks up the new host. */
function apiBase(): string {
  return resolveApiUrl();
}

function guessMime(uri: string, name: string): string {
  const fromName = name.split(".").pop()?.toLowerCase();
  const fromUri = uri.split("?")[0]?.split(".").pop()?.toLowerCase();
  const ext = fromName || fromUri;
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  return "image/jpeg";
}

function fileNameFromUri(uri: string, mime: string): string {
  const raw = uri.split("/").pop()?.split("?")[0] ?? "scan";
  if (raw.includes(".")) return raw;
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  return `scan.${ext}`;
}

async function appendImageFile(
  form: FormData,
  uri: string,
  source: "camera" | "upload",
): Promise<void> {
  const mime = guessMime(uri, uri);
  const name = fileNameFromUri(uri, mime);

  if (Platform.OS === "web") {
    // Web needs a real Blob/File — { uri, name, type } is RN-only and multer ignores it.
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error("Could not read the selected image in the browser.");
    }
    const blob = await response.blob();
    const type = blob.type || mime;
    form.append("image", new File([blob], name, { type }));
  } else {
    form.append("image", {
      uri,
      name,
      type: mime,
    } as unknown as Blob);
  }

  form.append("source", source);
}

export async function analyzeImage(
  uri: string,
  source: "camera" | "upload",
): Promise<Report> {
  const form = new FormData();
  await appendImageFile(form, uri, source);

  const controller = new AbortController();
  const timeoutMs = 120_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const base = apiBase();
  if (__DEV__) {
    console.log(`[AccessLens] POST ${base}/analyze`);
  }

  let response: Response;
  try {
    response = await fetch(`${base}/analyze`, {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        "Analysis timed out after 2 minutes. The Llama call may be slow or rate-limited — try again with a smaller image.",
      );
    }
    throw new Error(
      `Network request failed. Is the API running at ${base}? ` +
        (Platform.OS !== "web"
          ? "Phone and PC must be on the same Wi‑Fi. Restart Expo after switching networks so Metro picks up the new IP. Keep the API on 0.0.0.0:3001."
          : "Start the API with: cd apps/api && npm run dev"),
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let message = `Analyze failed (${response.status})`;
    try {
      const data = (await response.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  return (await response.json()) as Report;
}

export function getApiUrl(): string {
  return apiBase();
}
