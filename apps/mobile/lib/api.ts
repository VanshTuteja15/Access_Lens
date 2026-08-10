import Constants from "expo-constants";
import { Platform } from "react-native";
import type { AuthUser, ContrastStandard, Report } from "./types";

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
export function getApiUrl(): string {
  return resolveApiUrl();
}

function networkErrorMessage(base: string): string {
  return (
    `Can't reach the Design Lens API at ${base}. ` +
    (Platform.OS !== "web"
      ? "Phone and PC must be on the same Wi‑Fi. Restart Expo after switching networks so Metro picks up the new IP, and keep the API on 0.0.0.0:3001."
      : "Start the API with: cd apps/api && npm run dev")
  );
}

async function errorFromResponse(
  response: Response,
  fallback: string,
): Promise<Error> {
  let message = `${fallback} (${response.status})`;
  try {
    const data = (await response.json()) as { error?: string };
    if (data.error) message = data.error;
  } catch {
    // Non-JSON body — keep the status-code message.
  }
  const err = new Error(message) as Error & { status?: number };
  err.status = response.status;
  return err;
}

/* ------------------------------------------------------------------ *
 * Auth
 * ------------------------------------------------------------------ */

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const base = getApiUrl();
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(networkErrorMessage(base));
  }

  if (!response.ok) throw await errorFromResponse(response, "Request failed");
  return (await response.json()) as T;
}

export function signUp(
  email: string,
  password: string,
  displayName?: string,
): Promise<AuthResponse> {
  return postJson<AuthResponse>("/auth/signup", {
    email,
    password,
    displayName,
  });
}

export function signIn(email: string, password: string): Promise<AuthResponse> {
  return postJson<AuthResponse>("/auth/login", { email, password });
}

/** Confirms a stored token is still valid on app launch. */
export async function fetchMe(token: string): Promise<AuthUser> {
  const base = getApiUrl();
  let response: Response;
  try {
    response = await fetch(`${base}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error(networkErrorMessage(base));
  }
  if (!response.ok) throw await errorFromResponse(response, "Session check failed");
  const data = (await response.json()) as { user: AuthUser };
  return data.user;
}

/* ------------------------------------------------------------------ *
 * Analyze
 * ------------------------------------------------------------------ */

function guessMime(uri: string): string {
  const ext = uri.split("?")[0]?.split(".").pop()?.toLowerCase();
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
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
): Promise<void> {
  const mime = guessMime(uri);
  const name = fileNameFromUri(uri, mime);

  if (Platform.OS === "web") {
    // Web needs a real Blob/File — { uri, name, type } is RN-only and multer ignores it.
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error("Could not read the selected image in the browser.");
    }
    const blob = await response.blob();
    form.append("image", new File([blob], name, { type: blob.type || mime }));
  } else {
    form.append("image", { uri, name, type: mime } as unknown as Blob);
  }
}

export async function analyzeImage(opts: {
  uri: string;
  source: "camera" | "upload";
  token: string;
  contrastStandard: ContrastStandard;
}): Promise<Report> {
  const form = new FormData();
  await appendImageFile(form, opts.uri);
  form.append("source", opts.source);
  form.append("contrastStandard", opts.contrastStandard);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  const base = getApiUrl();

  if (__DEV__) console.log(`[Design Lens] POST ${base}/analyze`);

  let response: Response;
  try {
    response = await fetch(`${base}/analyze`, {
      method: "POST",
      body: form,
      headers: { Authorization: `Bearer ${opts.token}` },
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        "Analysis timed out after 2 minutes. The vision model may be slow or rate-limited — try again with a smaller image.",
      );
    }
    throw new Error(networkErrorMessage(base));
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) throw await errorFromResponse(response, "Analyze failed");
  return (await response.json()) as Report;
}
