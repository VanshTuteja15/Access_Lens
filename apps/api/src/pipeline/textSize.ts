import type {
  OcrDetection,
  Severity,
  TextSizeSignal,
} from "../types/report.js";

function severityForRelativeHeight(
  relativeHeight: number,
  threshold: number,
): Severity {
  if (relativeHeight < threshold * 0.55) return "high";
  if (relativeHeight < threshold) return "medium";
  return "low";
}

export function scoreTextSize(detections: OcrDetection[]): TextSizeSignal[] {
  const threshold = Number(process.env.TEXT_SIZE_RATIO_THRESHOLD ?? 0.035);
  const signals: TextSizeSignal[] = [];

  for (const det of detections) {
    const relativeHeight = det.region.h;
    if (relativeHeight < threshold && det.text.trim().length > 0) {
      signals.push({
        region: det.region,
        text: det.text,
        relativeHeight: Math.round(relativeHeight * 1000) / 1000,
        severity: severityForRelativeHeight(relativeHeight, threshold),
      });
    }
  }

  return signals;
}

export function readabilityScoreFromSignals(
  detections: OcrDetection[],
  fails: TextSizeSignal[],
): number {
  if (detections.length === 0) return 50;
  const failRatio = fails.length / detections.length;
  return Math.max(0, Math.min(100, Math.round(100 - failRatio * 90)));
}
