import type { Report } from "../types";

/** One saved Scan as it appears in the History list. */
export interface ScanRecord {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  issueCount: number;
  /** Persisted copy of the image, safe to render after an app restart. */
  imageUri: string | null;
  report: Report;
}

export interface HistoryStore {
  /** Creates tables on first run. Safe to call repeatedly. */
  init(): Promise<void>;
  /**
   * Persists a Report against a user. The source image is copied into app
   * storage first, because camera/gallery URIs are temporary.
   */
  save(
    userId: string,
    report: Report,
    imageUri: string | null,
  ): Promise<ScanRecord>;
  list(userId: string): Promise<ScanRecord[]>;
  get(userId: string, scanId: string): Promise<ScanRecord | null>;
  remove(userId: string, scanId: string): Promise<void>;
  clear(userId: string): Promise<void>;
}
