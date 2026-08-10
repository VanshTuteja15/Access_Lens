import type { Report } from "../types";
import type { HistoryStore, ScanRecord } from "./types";

/**
 * Browser fallback. expo-sqlite on web needs a WASM build step that would only
 * serve the dev preview, so History persists to localStorage instead — same
 * public interface, same durability across reloads.
 *
 * Blob URLs from the file picker die with the page, so on web we keep the
 * original data URL when one is available and otherwise drop the thumbnail.
 */
const KEY = "designlens.history.v1";

function readAll(): ScanRecord[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ScanRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(records: ScanRecord[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
  } catch (err) {
    console.warn("[Design Lens] History storage is full", err);
  }
}

function byNewest(a: ScanRecord, b: ScanRecord): number {
  return b.createdAt.localeCompare(a.createdAt);
}

export const historyStore: HistoryStore = {
  async init() {
    // localStorage needs no schema.
  },

  async save(userId, report: Report, imageUri) {
    const record: ScanRecord = {
      id: report.id,
      userId,
      title: report.title,
      createdAt: report.createdAt,
      issueCount: report.issues.length,
      // Only data URLs survive a reload; object URLs are revoked with the page.
      imageUri: imageUri?.startsWith("data:") ? imageUri : null,
      report,
    };

    const next = [record, ...readAll().filter((r) => r.id !== record.id)];
    writeAll(next);
    return record;
  },

  async list(userId) {
    return readAll()
      .filter((r) => r.userId === userId)
      .sort(byNewest);
  },

  async get(userId, scanId) {
    return (
      readAll().find((r) => r.userId === userId && r.id === scanId) ?? null
    );
  },

  async remove(userId, scanId) {
    writeAll(readAll().filter((r) => !(r.userId === userId && r.id === scanId)));
  },

  async clear(userId) {
    writeAll(readAll().filter((r) => r.userId !== userId));
  },
};
