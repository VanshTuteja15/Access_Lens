import type { OcrDetection, ScanSource } from "../types/report.js";

const NOISE = /^[^a-z0-9]+$/i;

function clean(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/[|_~`^]+/g, "")
    .trim();
}

/**
 * Pick a human label for the scan from the detected text.
 *
 * Heuristic: the most prominent line — biggest on-screen area, tie-broken by
 * height — is almost always the heading (a menu name, a slide title, a sign).
 * Falls back to a dated label when nothing usable was detected.
 */
export function deriveScanTitle(
  detections: OcrDetection[],
  source: ScanSource,
  now = new Date(),
): string {
  const candidates = detections
    .map((det) => ({ text: clean(det.text), region: det.region }))
    .filter(
      (c) =>
        c.text.length >= 3 &&
        c.text.length <= 60 &&
        !NOISE.test(c.text) &&
        /[a-z]/i.test(c.text),
    );

  if (candidates.length > 0) {
    const best = candidates.reduce((a, b) => {
      const areaA = a.region.w * a.region.h;
      const areaB = b.region.w * b.region.h;
      if (areaB > areaA) return b;
      if (areaB < areaA) return a;
      return b.region.h > a.region.h ? b : a;
    });

    const title =
      best.text.length > 42 ? `${best.text.slice(0, 41)}…` : best.text;
    return title;
  }

  const label = source === "camera" ? "Camera scan" : "Uploaded image";
  return `${label} — ${now.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}
