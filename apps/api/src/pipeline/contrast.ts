import sharp from "sharp";
import type {
  ContrastSignal,
  OcrDetection,
  Severity,
} from "../types/report.js";

function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(r: number, g: number, b: number): number {
  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

function contrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function severityForRatio(ratio: number, aaNormal: number): Severity {
  if (ratio < aaNormal * 0.6) return "high";
  if (ratio < aaNormal) return "medium";
  return "low";
}

/** Two-means clustering on RGB to estimate text vs background colours. */
function twoMeansColors(
  pixels: Buffer,
  width: number,
  height: number,
): { a: [number, number, number]; b: [number, number, number] } {
  const samples: [number, number, number][] = [];
  const step = Math.max(1, Math.floor(Math.min(width, height) / 24));

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 3;
      samples.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
    }
  }

  if (samples.length === 0) {
    return { a: [0, 0, 0], b: [255, 255, 255] };
  }

  let c1 = samples[0];
  let c2 = samples[Math.floor(samples.length / 2)] ?? [255, 255, 255];

  for (let iter = 0; iter < 8; iter++) {
    const g1: [number, number, number][] = [];
    const g2: [number, number, number][] = [];
    for (const p of samples) {
      const d1 =
        (p[0] - c1[0]) ** 2 + (p[1] - c1[1]) ** 2 + (p[2] - c1[2]) ** 2;
      const d2 =
        (p[0] - c2[0]) ** 2 + (p[1] - c2[1]) ** 2 + (p[2] - c2[2]) ** 2;
      (d1 <= d2 ? g1 : g2).push(p);
    }
    const mean = (g: [number, number, number][]) => {
      if (g.length === 0) return null;
      const sum = g.reduce(
        (acc, p) =>
          [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]] as [
            number,
            number,
            number,
          ],
        [0, 0, 0],
      );
      return [sum[0] / g.length, sum[1] / g.length, sum[2] / g.length] as [
        number,
        number,
        number,
      ];
    };
    c1 = mean(g1) ?? c1;
    c2 = mean(g2) ?? c2;
  }

  return { a: c1, b: c2 };
}

export async function scoreContrast(
  imageBuffer: Buffer,
  detections: OcrDetection[],
  imageWidth: number,
  imageHeight: number,
  threshold?: number,
): Promise<ContrastSignal[]> {
  const aaNormal = threshold ?? Number(process.env.CONTRAST_AA_NORMAL ?? 4.5);
  const signals: ContrastSignal[] = [];

  const image = sharp(imageBuffer);

  for (const det of detections) {
    const left = Math.max(0, Math.floor(det.region.x * imageWidth));
    const top = Math.max(0, Math.floor(det.region.y * imageHeight));
    const width = Math.max(
      2,
      Math.min(imageWidth - left, Math.ceil(det.region.w * imageWidth)),
    );
    const height = Math.max(
      2,
      Math.min(imageHeight - top, Math.ceil(det.region.h * imageHeight)),
    );

    try {
      const { data, info } = await image
        .clone()
        .extract({ left, top, width, height })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const { a, b } = twoMeansColors(data, info.width, info.height);
      const l1 = relativeLuminance(a[0], a[1], a[2]);
      const l2 = relativeLuminance(b[0], b[1], b[2]);
      const ratio = contrastRatio(l1, l2);
      const passesAa = ratio >= aaNormal;

      if (!passesAa) {
        signals.push({
          region: det.region,
          text: det.text,
          ratio: Math.round(ratio * 100) / 100,
          passesAa,
          severity: severityForRatio(ratio, aaNormal),
        });
      }
    } catch {
      // Skip crops that fail extract (edge boxes)
    }
  }

  return signals;
}

export function contrastScoreFromSignals(
  detections: OcrDetection[],
  fails: ContrastSignal[],
): number {
  if (detections.length === 0) return 50;
  const failRatio = fails.length / detections.length;
  return Math.max(0, Math.min(100, Math.round(100 - failRatio * 100)));
}
