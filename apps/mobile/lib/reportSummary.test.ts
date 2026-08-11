import { describe, expect, it } from "vitest";
import { buildReportSummary } from "./reportSummary";
import type { Report } from "./types";

function makeReport(overrides: Partial<Report> = {}): Report {
  return {
    id: "scan_1",
    title: "Menu - Cafe Luna",
    createdAt: "2026-08-10T14:45:00.000Z",
    source: "camera",
    scores: { contrast: 40, readability: 70, overall: 55 },
    wcagReference: "AA (guidance)",
    contrastStandard: "AA",
    issues: [
      {
        id: "a",
        category: "textSize",
        severity: "low",
        title: "Small caption",
        explanation: "Tiny.",
        suggestion: "Enlarge it.",
        relativeTextHeight: 0.02,
      },
      {
        id: "b",
        category: "contrast",
        severity: "high",
        title: "Insufficient colour contrast",
        explanation: "Grey on white.",
        suggestion: "Darken the text.",
        measuredContrastRatio: 2.1,
      },
      {
        id: "c",
        category: "layout",
        severity: "medium",
        title: "Heading order",
        explanation: "Skips levels.",
        suggestion: "Use H1 then H2.",
      },
    ],
    ...overrides,
  };
}

describe("buildReportSummary", () => {
  it("includes the title and every score", () => {
    const summary = buildReportSummary(makeReport());
    expect(summary).toContain("Menu - Cafe Luna");
    expect(summary).toContain("Overall 55/100");
    expect(summary).toContain("Contrast 40/100");
    expect(summary).toContain("Readability 70/100");
  });

  it("states which standard was used", () => {
    expect(buildReportSummary(makeReport())).toContain("WCAG AA");
  });

  it("counts the issues", () => {
    expect(buildReportSummary(makeReport())).toContain("3 ISSUES FOUND");
  });

  // A shared summary gets skimmed, so the worst problem has to come first
  // even though the Report itself may list issues in another order.
  it("lists the most severe issue first", () => {
    const summary = buildReportSummary(makeReport());
    expect(summary.indexOf("Insufficient colour contrast")).toBeLessThan(
      summary.indexOf("Small caption"),
    );
  });

  it("includes each fix", () => {
    expect(buildReportSummary(makeReport())).toContain("Fix: Darken the text.");
  });

  it("says so when no issues were found", () => {
    const summary = buildReportSummary(makeReport({ issues: [] }));
    expect(summary).toContain("No major accessibility issues");
  });

  it("truncates past five issues", () => {
    const many = makeReport({
      issues: Array.from({ length: 8 }, (_, i) => ({
        id: `x${i}`,
        category: "contrast" as const,
        severity: "high" as const,
        title: `Issue ${i}`,
        explanation: "Grey on white.",
        suggestion: "Darken the text.",
      })),
    });
    expect(buildReportSummary(many)).toContain("…and 3 more issues.");
  });

  it("flags a demo report so nobody quotes sample data as real", () => {
    expect(buildReportSummary(makeReport({ demo: true }))).toContain(
      "sample data",
    );
    expect(buildReportSummary(makeReport())).not.toContain("sample data");
  });
});
