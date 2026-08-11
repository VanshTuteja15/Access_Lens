import { randomUUID } from "node:crypto";

export type IssueCategory = "contrast" | "textSize" | "layout" | "altText";
export type Severity = "high" | "medium" | "low";
export type ScanSource = "camera" | "upload";
export type ContrastStandard = "AA" | "AAA";

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Issue {
  id: string;
  category: IssueCategory;
  severity: Severity;
  title: string;
  explanation: string;
  suggestion: string;
  region?: Region;
  measuredContrastRatio?: number;
  relativeTextHeight?: number;
}

export interface ReportScores {
  contrast: number;
  readability: number;
  overall: number;
}

export interface Report {
  id: string;
  /** Human-readable label derived from the scanned text, e.g. "Menu - Cafe Luna". */
  title: string;
  createdAt: string;
  source: ScanSource;
  scores: ReportScores;
  wcagReference: string;
  contrastStandard: ContrastStandard;
  /** Small JPEG data URL so History has something to show. */
  thumbnail?: string;
  issues: Issue[];
  /**
   * True when no NVIDIA key was configured and the Report was produced from
   * built-in sample text regions rather than a real analysis.
   */
  demo?: boolean;
  partial?: boolean;
  partialReason?: string;
}

export interface OcrDetection {
  text: string;
  confidence: number;
  /** Normalized 0–1 box relative to image width/height */
  region: Region;
}

export interface ContrastSignal {
  region: Region;
  text: string;
  ratio: number;
  passesAa: boolean;
  severity: Severity;
}

export interface TextSizeSignal {
  region: Region;
  text: string;
  relativeHeight: number;
  severity: Severity;
}

export function newIssueId(): string {
  return `iss_${randomUUID().slice(0, 8)}`;
}

export function newScanId(): string {
  return `scan_${randomUUID().slice(0, 12)}`;
}
