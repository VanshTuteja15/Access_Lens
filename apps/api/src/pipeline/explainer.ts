import type {
  ContrastSignal,
  ContrastStandard,
  Issue,
  IssueCategory,
  Severity,
  TextSizeSignal,
} from "../types/report.js";
import { newIssueId } from "../types/report.js";
import { askVision, extractJson, isVisionConfigured } from "./visionClient.js";

function truncate(text: string, max = 48): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function severityRank(s: string): number {
  return s === "high" ? 0 : s === "medium" ? 1 : 2;
}

/**
 * Issues derived purely from local measurement.
 *
 * These are the authoritative baseline: the contrast ratios come from real
 * sRGB luminance maths on the image crops, never from a language model. The
 * explainer may reword them, but must not change the numbers.
 */
export function buildMeasuredIssues(
  contrast: ContrastSignal[],
  textSize: TextSizeSignal[],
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

  return sortBySeverity(issues);
}

export function sortBySeverity(issues: Issue[]): Issue[] {
  return [...issues].sort(
    (a, b) => severityRank(a.severity) - severityRank(b.severity),
  );
}

/* ------------------------------------------------------------------ *
 * Vision explainer
 * ------------------------------------------------------------------ */

/** Categories the local maths cannot detect, so only these may be invented. */
const MODEL_ONLY_CATEGORIES: IssueCategory[] = ["layout", "altText"];
const VALID_SEVERITIES: Severity[] = ["high", "medium", "low"];
const MAX_NEW_ISSUES = 4;

interface ModelIssue {
  ref?: unknown;
  category?: unknown;
  severity?: unknown;
  title?: unknown;
  explanation?: unknown;
  suggestion?: unknown;
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length < 3) return null;
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

function buildPrompt(
  measured: Issue[],
  standard: ContrastStandard,
  ocrText: string[],
): string {
  const evidence = measured.map((issue) => ({
    id: issue.id,
    category: issue.category,
    severity: issue.severity,
    measuredContrastRatio: issue.measuredContrastRatio,
    relativeTextHeight: issue.relativeTextHeight,
  }));

  return [
    "You are an accessibility reviewer helping someone who is not an expert.",
    "",
    `The image has already been measured against WCAG ${standard}. These measurements are FACTS you must not contradict or recalculate:`,
    JSON.stringify(evidence),
    "",
    ocrText.length > 0
      ? `Text detected in the image: ${JSON.stringify(ocrText.slice(0, 20))}`
      : "No text was reliably detected.",
    "",
    "Do two things:",
    "1. For each measured issue above, rewrite it in plain, friendly language a non-expert understands. Reference it by its exact id in the `ref` field. Do not restate the raw numbers; explain what they mean for a real reader.",
    `2. Looking at the image, report up to ${MAX_NEW_ISSUES} ADDITIONAL problems that measurement cannot catch. Only these categories are allowed: "layout" (unclear reading order, missing heading hierarchy, cramped or confusing structure) and "altText" (meaningful images or icons that would need a text alternative). Omit the \`ref\` field for these. If you see none, return none — do not invent problems.`,
    "",
    "Reply with ONLY this JSON, no markdown fences and no commentary:",
    '{"issues":[{"ref":"<id or omit>","category":"contrast|textSize|layout|altText","severity":"high|medium|low","title":"<max 60 chars>","explanation":"<1-2 sentences>","suggestion":"<one concrete action>"}]}',
  ].join("\n");
}

/**
 * Merge model output over the measured baseline.
 *
 * Deliberately conservative: the model may reword a measured issue and may add
 * issues in categories local analysis can't reach, but it can never alter a
 * measured ratio, region, category or severity. Anything unrecognised is
 * dropped rather than trusted.
 */
export function mergeExplainerOutput(
  measured: Issue[],
  raw: { issues?: ModelIssue[] } | null,
): Issue[] {
  if (!raw || !Array.isArray(raw.issues)) return sortBySeverity(measured);

  const byId = new Map(measured.map((issue) => [issue.id, { ...issue }]));
  const added: Issue[] = [];
  const seenRefs = new Set<string>();

  for (const entry of raw.issues) {
    const title = cleanText(entry.title, 70);
    const explanation = cleanText(entry.explanation, 400);
    const suggestion = cleanText(entry.suggestion, 400);

    const ref = typeof entry.ref === "string" ? entry.ref : null;

    if (ref && byId.has(ref)) {
      // One rewrite per measured issue; ignore duplicates.
      if (seenRefs.has(ref)) continue;
      seenRefs.add(ref);

      const target = byId.get(ref)!;
      // Numbers, region, category and severity stay as measured.
      if (title) target.title = title;
      if (explanation) target.explanation = explanation;
      if (suggestion) target.suggestion = suggestion;
      continue;
    }

    if (added.length >= MAX_NEW_ISSUES) continue;
    if (!title || !explanation || !suggestion) continue;

    const category = entry.category as IssueCategory;
    if (!MODEL_ONLY_CATEGORIES.includes(category)) continue;

    const severity = VALID_SEVERITIES.includes(entry.severity as Severity)
      ? (entry.severity as Severity)
      : "medium";

    added.push({
      id: newIssueId(),
      category,
      severity,
      title,
      explanation,
      suggestion,
    });
  }

  return sortBySeverity([...byId.values(), ...added]);
}

export interface ExplainResult {
  issues: Issue[];
  /** Set when the explainer was skipped or failed, for the partial report. */
  failureReason?: string;
}

/**
 * Second vision pass: plain-language explanations plus the layout and
 * alt-text issues that contrast maths can't see (FR-06, FR-07, FR-08).
 *
 * Never throws — a failed explainer degrades to the measured baseline and a
 * partial report, which is the behaviour the domain model specifies.
 */
export async function explainIssues(opts: {
  dataUrl: string;
  measured: Issue[];
  contrastStandard: ContrastStandard;
  ocrText: string[];
}): Promise<ExplainResult> {
  if (!isVisionConfigured()) {
    return {
      issues: opts.measured,
      failureReason:
        "Explanations are in demo mode — no NVIDIA API key is configured.",
    };
  }

  try {
    const content = await askVision({
      label: "explainer",
      prompt: buildPrompt(opts.measured, opts.contrastStandard, opts.ocrText),
      dataUrl: opts.dataUrl,
      maxTokens: 1400,
      temperature: 0.2,
    });

    const parsed = extractJson<{ issues?: ModelIssue[] }>(content);
    if (!parsed) {
      console.warn(
        `[Design Lens] explainer returned unparseable output: ${content.slice(0, 300).replace(/\s+/g, " ")}`,
      );
      return {
        issues: opts.measured,
        failureReason:
          "The explainer response couldn’t be read, so measured findings are shown without rewritten wording.",
      };
    }

    const merged = mergeExplainerOutput(opts.measured, parsed);
    console.log(
      `[Design Lens] explainer ok — ${merged.length} issues (${merged.length - opts.measured.length} added)`,
    );
    return { issues: merged };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Explainer failed";
    console.warn(`[Design Lens] explainer failed: ${message}`);
    return {
      issues: opts.measured,
      failureReason:
        "Suggestions couldn’t be generated this time. Measured contrast and text-size findings are still accurate.",
    };
  }
}
