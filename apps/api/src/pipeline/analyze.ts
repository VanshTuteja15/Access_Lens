import sharp from "sharp";
import { cacheReport } from "../cache.js";
import { isNvidiaKeyConfigured } from "../nvidiaKeys.js";
import type {
  ContrastStandard,
  Report,
  ScanSource,
} from "../types/report.js";
import { newScanId } from "../types/report.js";
import { contrastScoreFromSignals, scoreContrast } from "./contrast.js";
import { buildMeasuredIssues } from "./explainer.js";
import { extractTextRegions } from "./ocr.js";
import { deriveScanTitle } from "./title.js";
import { readabilityScoreFromSignals, scoreTextSize } from "./textSize.js";

/** WCAG minimum contrast for normal-size text. */
function thresholdFor(standard: ContrastStandard): number {
  if (standard === "AAA") {
    return Number(process.env.CONTRAST_AAA_NORMAL ?? 7);
  }
  return Number(process.env.CONTRAST_AA_NORMAL ?? 4.5);
}

export async function analyzeImage(opts: {
  buffer: Buffer;
  mimeType: string;
  source: ScanSource;
  contrastStandard?: ContrastStandard;
}): Promise<Report> {
  const started = Date.now();
  const contrastStandard: ContrastStandard = opts.contrastStandard ?? "AA";
  const contrastThreshold = thresholdFor(contrastStandard);

  console.log(
    `[Design Lens] /analyze start source=${opts.source} bytes=${opts.buffer.length} standard=${contrastStandard}`,
  );

  const meta = await sharp(opts.buffer).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (!width || !height) {
    throw new Error("Could not read image dimensions.");
  }

  // OCR (or Llama fallback) → text boxes; contrast/size stay local
  const { detections, extraIssues, source: textSource } = await extractTextRegions(
    opts.buffer,
    opts.mimeType,
    width,
    height,
  );
  console.log(
    `[Design Lens] text source=${textSource} detections=${detections.length}`,
  );

  const contrastSignals = await scoreContrast(
    opts.buffer,
    detections,
    width,
    height,
    contrastThreshold,
  );
  const textSizeSignals = scoreTextSize(detections);

  const contrastScore = contrastScoreFromSignals(detections, contrastSignals);
  const readabilityScore = readabilityScoreFromSignals(
    detections,
    textSizeSignals,
  );

  const issues = buildMeasuredIssues(
    contrastSignals,
    textSizeSignals,
    extraIssues,
    contrastThreshold,
  );

  const overall = Math.round(contrastScore * 0.5 + readabilityScore * 0.5);

  const report: Report = {
    id: newScanId(),
    title: deriveScanTitle(detections, opts.source),
    createdAt: new Date().toISOString(),
    source: opts.source,
    scores: {
      contrast: contrastScore,
      readability: readabilityScore,
      overall,
    },
    wcagReference: `${contrastStandard} (guidance)`,
    contrastStandard,
    issues,
    ...(!isNvidiaKeyConfigured()
      ? {
          partial: true,
          partialReason:
            "Demo mode (no NVIDIA API key). Set NVIDIA_EXPLAINER_API_KEY for live analysis.",
        }
      : textSource === "llama-vision"
        ? {
            partial: true,
            partialReason:
              "Used Llama vision for text boxes (OCR NIM unavailable). Contrast scores are approximate.",
          }
        : {}),
  };

  cacheReport(report);
  console.log(
    `[Design Lens] /analyze done in ${Date.now() - started}ms — ${issues.length} issues, overall=${overall}`,
  );
  return report;
}
