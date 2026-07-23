import type { Report } from "./types/report.js";

const TTL_MS = 15 * 60 * 1000;
const store = new Map<string, { report: Report; expiresAt: number }>();

export function cacheReport(report: Report): void {
  store.set(report.id, { report, expiresAt: Date.now() + TTL_MS });
}

export function getCachedReport(id: string): Report | undefined {
  const entry = store.get(id);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    store.delete(id);
    return undefined;
  }
  return entry.report;
}
