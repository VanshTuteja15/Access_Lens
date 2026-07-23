import type { ScanSession } from "./types";

let session: ScanSession | null = null;

export function setScanSession(next: ScanSession): void {
  session = next;
}

export function getScanSession(): ScanSession | null {
  return session;
}

export function getReportById(id: string): ScanSession | null {
  if (!session || session.report.id !== id) return null;
  return session;
}

export function getIssue(reportId: string, issueId: string) {
  const s = getReportById(reportId);
  if (!s) return null;
  const issue = s.report.issues.find((i) => i.id === issueId);
  if (!issue) return null;
  return { session: s, issue };
}
