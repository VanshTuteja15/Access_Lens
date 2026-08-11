export type IssueCategory = "contrast" | "textSize" | "layout" | "altText";
export type Severity = "high" | "medium" | "low";
export type ScanSource = "camera" | "upload";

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

export interface Report {
  id: string;
  createdAt: string;
  source: ScanSource;
  scores: {
    contrast: number;
    readability: number;
    overall: number;
  };
  wcagReference: string;
  issues: Issue[];
  partial?: boolean;
  partialReason?: string;
}

/** Client-held session: report + local image for overlays */
export interface ScanSession {
  report: Report;
  localImageUri: string;
}
