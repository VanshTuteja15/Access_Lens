function looksLikeKey(value: string | undefined): value is string {
  return Boolean(
    value && !value.includes("your-key") && value.startsWith("nvapi-"),
  );
}

/** Shared NVIDIA key (OCR NIM + Llama). */
export function getNvidiaApiKey(): string | undefined {
  if (looksLikeKey(process.env.NVIDIA_EXPLAINER_API_KEY)) {
    return process.env.NVIDIA_EXPLAINER_API_KEY;
  }
  if (looksLikeKey(process.env.NVIDIA_OCR_API_KEY)) {
    return process.env.NVIDIA_OCR_API_KEY;
  }
  if (looksLikeKey(process.env.NVIDIA_API_KEY)) {
    return process.env.NVIDIA_API_KEY;
  }
  return undefined;
}

export function getLlamaApiKey(): string | undefined {
  return getNvidiaApiKey();
}

export function getOcrApiKey(): string | undefined {
  return getNvidiaApiKey();
}

/** @deprecated */
export function getExplainerApiKey(): string | undefined {
  return getNvidiaApiKey();
}

export function isLlamaConfigured(): boolean {
  return Boolean(getNvidiaApiKey());
}

export function isOcrKeyConfigured(): boolean {
  return Boolean(getNvidiaApiKey());
}

export function isNvidiaKeyConfigured(): boolean {
  return Boolean(getNvidiaApiKey());
}
