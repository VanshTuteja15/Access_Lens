import type {
  ContrastSignal,
  Issue,
  TextSizeSignal,
} from "../types/report.js";
import { newIssueId } from "../types/report.js";

function truncate(text: string, max = 48): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function severityRank(s: string): number {
  return s === "high" ? 0 : s === "medium" ? 1 : 2;
}

/** Build measured contrast / text-size issues (no second LLM call). */
export function buildMeasuredIssues(
  contrast: ContrastSignal[],
  textSize: TextSizeSignal[],
  extraIssues: Issue[] = [],
  contrastThreshold = 4.5,
): Issue[] {
  const issues: Issue[] = [];
  const largeThreshold = contrastThreshold >= 7 ? 4.5 : 3;

  for (const signal of contrast) {
    issues.push({
      id: newIssueId(),
      category: "contrast",
      severity: signal.severity,
      title: "Insufficient colour contrast",
      explanation: `The text “${truncate(signal.text)}” measures about ${signal.ratio}:1 against its background, which is difficult to read for many people. The guideline for normal text is at least ${contrastThreshold}:1.`,
      suggestion: `Darken the text or lighten the background until the contrast ratio reaches ${contrastThreshold}:1 (${largeThreshold}:1 for large text).`,
      region: signal.region,
      measuredContrastRatio: signal.ratio,
    });
  }

  for (const signal of textSize) {
    issues.push({
      id: newIssueId(),
      category: "textSize",
      severity: signal.severity,
      title: "Text may be too small to read",
      explanation: `“${truncate(signal.text)}” is only about ${Math.round(signal.relativeHeight * 100)}% of the image height, so it may be illegible on small screens. This is guidance from the photo — not a true point-size measurement.`,
      suggestion:
        "Enlarge the text, reduce surrounding clutter, or move closer / fill more of the frame when scanning.",
      region: signal.region,
      relativeTextHeight: signal.relativeHeight,
    });
  }

  issues.push(...extraIssues);

  return issues.sort(
    (a, b) => severityRank(a.severity) - severityRank(b.severity),
  );
}
