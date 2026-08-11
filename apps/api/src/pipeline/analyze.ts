import sharp from "sharp";
import { cacheReport } from "../cache.js";
import type {
  ContrastStandard,
  Report,
  ScanSource,
} from "../types/report.js";
import { newScanId } from "../types/report.js";
import { contrastScoreFromSignals, scoreContrast } from "./contrast.js";
import { buildMeasuredIssues, explainIssues } from "./explainer.js";
import { extractTextRegions } from "./ocr.js";
import { buildThumbnail } from "./thumbnail.js";
import { deriveScanTitle } from "./title.js";
import { readabilityScoreFromSignals, scoreTextSize } from "./textSize.js";
import { imageDataUrl } from "./visionClient.js";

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

  // 1. Text regions — OCR NIM, falling back to vision, falling back to demo.
  const { detections, source: textSource } = await extractTextRegions(
    opts.buffer,
    opts.mimeType,
    width,
    height,
  );
  console.log(
    `[Design Lens] text source=${textSource} detections=${detections.length}`,
  );

  // 2. Local measurement. These numbers are authoritative and never model-derived.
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
  const measured = buildMeasuredIssues(
    contrastSignals,
    textSizeSignals,
    contrastThreshold,
  );

  // 3. Vision explainer — plain language, plus layout/alt-text issues that
  //    measurement can't see. Degrades to `measured` on any failure.
  const isDemo = textSource === "demo";
  const explained = isDemo
    ? { issues: measured, failureReason: undefined }
    : await explainIssues({
        dataUrl: await imageDataUrl(opts.buffer),
        measured,
        contrastStandard,
        ocrText: detections.map((d) => d.text),
      });

  const thumbnail = await buildThumbnail(opts.buffer);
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
    issues: explained.issues,
    ...(thumbnail ? { thumbnail } : {}),
    // Demo mode is a first-class state, not a failure: every screen still
    // works so the app can be reviewed without anyone signing up for a key.
    ...(isDemo
      ? {
          demo: true,
          partialReason:
            "These findings come from built-in sample data, not from your image. " +
            "The server has no NVIDIA API key, so live analysis is switched off — " +
            "everything else in the app works normally.",
        }
      : explained.failureReason
        ? { partial: true, partialReason: explained.failureReason }
        : textSource === "llama-vision"
          ? {
              partial: true,
              partialReason:
                "Used vision text extraction (OCR NIM unavailable). Contrast scores are approximate.",
            }
          : {}),
  };

  cacheReport(report);
  console.log(
    `[Design Lens] /analyze done in ${Date.now() - started}ms — ${report.issues.length} issues, overall=${overall}`,
  );
  return report;
}
