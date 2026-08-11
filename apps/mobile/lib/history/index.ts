import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import type { Report } from "../types";
import type { HistoryStore, ScanRecord } from "./types";

/**
 * Firestore document shape at users/{uid}/scans/{scanId}.
 *
 * The full-size image is never stored: Firebase Storage requires the paid
 * Blaze plan, and this project stays on the free Spark plan. The Report does
 * carry a small JPEG data URL (a few KB, well under Firestore's 1 MB document
 * limit), so History thumbnails sync across devices for free. Only the
 * original full-resolution capture is device-local and transient.
 */
interface ScanDoc {
  userId: string;
  title: string;
  createdAt: string;
  issueCount: number;
  report: Report;
}

function scanDoc(userId: string, scanId: string) {
  return doc(db, "users", userId, "scans", scanId);
}

function scanCollection(userId: string) {
  return collection(db, "users", userId, "scans");
}

function toRecord(id: string, data: ScanDoc): ScanRecord {
  return {
    id,
    userId: data.userId,
    title: data.title,
    createdAt: data.createdAt,
    issueCount: data.issueCount,
    // The full-size image is never stored, but the Report carries a small
    // JPEG data URL that survives the round trip through Firestore.
    imageUri: data.report.thumbnail ?? null,
    report: data.report,
  };
}

export const historyStore: HistoryStore = {
  async init() {
    // Firebase manages schema; nothing to set up on the client.
  },

  async save(userId, report) {
    const data: ScanDoc = {
      userId,
      title: report.title,
      createdAt: report.createdAt,
      issueCount: report.issues.length,
      report,
    };

    await setDoc(scanDoc(userId, report.id), data);
    return toRecord(report.id, data);
  },

  async list(userId) {
    const snap = await getDocs(
      query(scanCollection(userId), orderBy("createdAt", "desc")),
    );
    return snap.docs.map((d) => toRecord(d.id, d.data() as ScanDoc));
  },

  async get(userId, scanId) {
    const snap = await getDoc(scanDoc(userId, scanId));
    return snap.exists() ? toRecord(scanId, snap.data() as ScanDoc) : null;
  },

  async remove(userId, scanId) {
    await deleteDoc(scanDoc(userId, scanId));
  },

  async clear(userId) {
    const snap = await getDocs(scanCollection(userId));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  },
};

export type { HistoryStore, ScanRecord } from "./types";
