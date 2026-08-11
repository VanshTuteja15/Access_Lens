import { describe, expect, it } from "vitest";
import { extractJson } from "./visionClient.js";

describe("extractJson", () => {
  it("parses a clean JSON response", () => {
    expect(extractJson<{ issues: unknown[] }>('{"issues":[]}')).toEqual({
      issues: [],
    });
  });

  // Instruction-tuned models add fences and chatter no matter how firmly the
  // prompt forbids it, so both have to be tolerated.
  it("parses JSON wrapped in a markdown fence", () => {
    const parsed = extractJson<{ issues: unknown[] }>(
      '```json\n{"issues":[{"a":1}]}\n```',
    );
    expect(parsed?.issues).toHaveLength(1);
  });

  it("parses JSON buried in prose", () => {
    const parsed = extractJson<{ issues: unknown[] }>(
      'Sure! Here you go:\n{"issues":[{"a":1}]}\nHope that helps.',
    );
    expect(parsed?.issues).toHaveLength(1);
  });

  it("parses a bare array", () => {
    expect(extractJson<number[]>("[1,2,3]")).toEqual([1, 2, 3]);
  });

  it.each<[string, string]>([
    ["prose with no JSON", "no json at all here"],
    ["an empty string", ""],
    ["an unterminated object", '{"issues": ['],
  ])("returns null for %s", (_label, input) => {
    expect(extractJson(input)).toBeNull();
  });
});
