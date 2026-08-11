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

export interface Report {
  id: string;
  title: string;
  createdAt: string;
  source: ScanSource;
  scores: {
    contrast: number;
    readability: number;
    overall: number;
  };
  wcagReference: string;
  contrastStandard: ContrastStandard;
  /** Small JPEG data URL, safe to render after the local image is gone. */
  thumbnail?: string;
  issues: Issue[];
  /** Report built from sample data because the server has no NVIDIA key. */
  demo?: boolean;
  partial?: boolean;
  partialReason?: string;
}

/** A Report plus the on-device image it was produced from. */
export interface ScanSession {
  report: Report;
  localImageUri: string;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
}
