import { describe, expect, it } from "vitest";
import type { ContrastSignal, Issue, TextSizeSignal } from "../types/report.js";
import { buildMeasuredIssues, mergeExplainerOutput } from "./explainer.js";

const contrastSignal: ContrastSignal = {
  region: { x: 0.1, y: 0.1, w: 0.5, h: 0.05 },
  text: "Specials",
  ratio: 2.1,
  passesAa: false,
  severity: "high",
};

const textSizeSignal: TextSizeSignal = {
  region: { x: 0.1, y: 0.4, w: 0.4, h: 0.02 },
  text: "Fine print",
  relativeHeight: 0.02,
  severity: "medium",
};

function baseline(): Issue[] {
  return buildMeasuredIssues([contrastSignal], [textSizeSignal], 4.5);
}

function contrastIssue(issues: Issue[]): Issue {
  const found = issues.find((i) => i.category === "contrast");
  if (!found) throw new Error("expected a contrast issue in the baseline");
  return found;
}

describe("buildMeasuredIssues", () => {
  it("produces one issue per measured signal", () => {
    expect(baseline()).toHaveLength(2);
  });

  it("records the measured ratio", () => {
    expect(contrastIssue(baseline()).measuredContrastRatio).toBe(2.1);
  });

  it("sorts the most severe issue first", () => {
    expect(baseline()[0].severity).toBe("high");
  });
});

describe("mergeExplainerOutput", () => {
  it("rewords an issue the model referenced by id", () => {
    const measured = baseline();
    const id = contrastIssue(measured).id;

    const merged = mergeExplainerOutput(measured, {
      issues: [
        {
          ref: id,
          title: "Hard to read menu text",
          explanation: "The grey on white is faint.",
          suggestion: "Use a darker green.",
        },
      ],
    });

    expect(merged.find((i) => i.id === id)?.title).toBe(
      "Hard to read menu text",
    );
  });

  it("adds layout and alt-text issues the model found", () => {
    const merged = mergeExplainerOutput(baseline(), {
      issues: [
        {
          category: "layout",
          severity: "medium",
          title: "No clear heading order",
          explanation: "Sections run together.",
          suggestion: "Add headings.",
        },
        {
          category: "altText",
          severity: "low",
          title: "Logo needs a description",
          explanation: "The logo has no text alternative.",
          suggestion: "Add alt text.",
        },
      ],
    });

    expect(merged).toHaveLength(4);
    expect(merged.some((i) => i.category === "layout")).toBe(true);
    expect(merged.some((i) => i.category === "altText")).toBe(true);
  });

  // The whole point of the merge step: measurement wins over the model.
  describe("protects local measurements", () => {
    it("keeps the measured ratio, severity, category and region", () => {
      const measured = baseline();
      const id = contrastIssue(measured).id;

      const merged = mergeExplainerOutput(measured, {
        issues: [
          {
            ref: id,
            title: "Reworded",
            explanation: "Some explanation.",
            suggestion: "Do this instead.",
            // Everything below must be ignored.
            measuredContrastRatio: 99,
            severity: "low",
            category: "layout",
            region: { x: 9, y: 9, w: 9, h: 9 },
          } as never,
        ],
      });

      const target = merged.find((i) => i.id === id);
      expect(target?.measuredContrastRatio).toBe(2.1);
      expect(target?.severity).toBe("high");
      expect(target?.category).toBe("contrast");
      expect(target?.region?.x).toBe(0.1);
    });

    it("refuses to invent contrast or text-size issues", () => {
      const merged = mergeExplainerOutput(baseline(), {
        issues: [
          {
            category: "contrast",
            severity: "high",
            title: "Invented contrast issue",
            explanation: "Made up.",
            suggestion: "No.",
          },
          {
            category: "textSize",
            severity: "high",
            title: "Invented size issue",
            explanation: "Made up.",
            suggestion: "No.",
          },
        ],
      });

      expect(merged).toHaveLength(2);
    });
  });

  describe("survives malformed output", () => {
    type RawOutput = Parameters<typeof mergeExplainerOutput>[1];

    it.each<[string, RawOutput]>([
      ["null", null],
      ["no issues key", {}],
      ["issues is not an array", { issues: "nope" as never }],
    ])("falls back to the baseline when given %s", (_label, raw) => {
      expect(mergeExplainerOutput(baseline(), raw)).toHaveLength(2);
    });

    it("caps how many issues the model may add", () => {
      const merged = mergeExplainerOutput(baseline(), {
        issues: Array.from({ length: 12 }, (_, i) => ({
          category: "layout",
          severity: "low",
          title: `Layout problem ${i}`,
          explanation: "Something is off.",
          suggestion: "Fix it.",
        })),
      });

      expect(merged).toHaveLength(2 + 4);
    });

    it("drops entries with missing or too-short fields", () => {
      const merged = mergeExplainerOutput(baseline(), {
        issues: [
          {
            category: "layout",
            severity: "low",
            title: "Empty explanation",
            explanation: "",
            suggestion: "Fix it.",
          },
          {
            category: "layout",
            severity: "low",
            title: "x",
            explanation: "Too short a title.",
            suggestion: "Fix it.",
          },
        ],
      });

      expect(merged).toHaveLength(2);
    });

    it("defaults an unrecognised severity to medium", () => {
      const merged = mergeExplainerOutput(baseline(), {
        issues: [
          {
            category: "layout",
            severity: "catastrophic",
            title: "Valid layout issue",
            explanation: "Something is off.",
            suggestion: "Fix it.",
          },
        ],
      });

      expect(merged.find((i) => i.category === "layout")?.severity).toBe(
        "medium",
      );
    });

    it("ignores a second rewrite of the same issue", () => {
      const measured = baseline();
      const id = contrastIssue(measured).id;

      const merged = mergeExplainerOutput(measured, {
        issues: [
          { ref: id, title: "First", explanation: "aaa", suggestion: "bbb" },
          { ref: id, title: "Second", explanation: "ccc", suggestion: "ddd" },
        ],
      });

      expect(merged.find((i) => i.id === id)?.title).toBe("First");
    });

    it("treats an unknown ref as a new issue rather than dropping it", () => {
      const merged = mergeExplainerOutput(baseline(), {
        issues: [
          {
            ref: "does-not-exist",
            category: "layout",
            severity: "medium",
            title: "Orphaned reference",
            explanation: "Something is off.",
            suggestion: "Fix it.",
          },
        ],
      });

      expect(merged).toHaveLength(3);
    });

    it("truncates an over-long title", () => {
      const merged = mergeExplainerOutput(baseline(), {
        issues: [
          {
            category: "layout",
            severity: "low",
            title: "z".repeat(300),
            explanation: "Something is off.",
            suggestion: "Fix it.",
          },
        ],
      });

      const added = merged.find((i) => i.category === "layout");
      expect(added?.title.length).toBeLessThanOrEqual(70);
    });
  });
});
