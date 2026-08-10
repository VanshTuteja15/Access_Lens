import * as FileSystem from "expo-file-system/legacy";
import * as SQLite from "expo-sqlite";
import type { Report } from "../types";
import type { HistoryStore, ScanRecord } from "./types";

const DB_NAME = "designlens.db";
const IMAGE_DIR = `${FileSystem.documentDirectory}scans/`;

interface Row {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  issue_count: number;
  image_uri: string | null;
  report_json: string;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS scans (
          id          TEXT PRIMARY KEY NOT NULL,
          user_id     TEXT NOT NULL,
          title       TEXT NOT NULL,
          created_at  TEXT NOT NULL,
          issue_count INTEGER NOT NULL,
          image_uri   TEXT,
          report_json TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_scans_user_created
          ON scans (user_id, created_at DESC);
      `);
      return db;
    })();
  }
  return dbPromise;
}

function toRecord(row: Row): ScanRecord {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    createdAt: row.created_at,
    issueCount: row.issue_count,
    imageUri: row.image_uri,
    report: JSON.parse(row.report_json) as Report,
  };
}

/**
 * Camera and gallery URIs point at cache locations the OS can reclaim, so the
 * image is copied into the app's document directory before we reference it
 * from the database.
 */
async function persistImage(
  scanId: string,
  sourceUri: string | null,
): Promise<string | null> {
  if (!sourceUri) return null;
  try {
    const info = await FileSystem.getInfoAsync(IMAGE_DIR);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(IMAGE_DIR, { intermediates: true });
    }
    const ext = sourceUri.split("?")[0]?.split(".").pop()?.toLowerCase();
    const safeExt = ext && ext.length <= 4 ? ext : "jpg";
    const dest = `${IMAGE_DIR}${scanId}.${safeExt}`;
    await FileSystem.copyAsync({ from: sourceUri, to: dest });
    return dest;
  } catch (err) {
    console.warn("[Design Lens] Could not persist scan image", err);
    return null;
  }
}

async function deleteImage(uri: string | null): Promise<void> {
  if (!uri || !uri.startsWith(IMAGE_DIR)) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // A missing file is not worth surfacing to the user.
  }
}

export const historyStore: HistoryStore = {
  async init() {
    await getDb();
  },

  async save(userId, report, imageUri) {
    const db = await getDb();
    const storedUri = await persistImage(report.id, imageUri);

    const record: ScanRecord = {
      id: report.id,
      userId,
      title: report.title,
      createdAt: report.createdAt,
      issueCount: report.issues.length,
      imageUri: storedUri,
      report,
    };

    await db.runAsync(
      `INSERT OR REPLACE INTO scans
         (id, user_id, title, created_at, issue_count, image_uri, report_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.userId,
        record.title,
        record.createdAt,
        record.issueCount,
        record.imageUri,
        JSON.stringify(report),
      ],
    );

    return record;
  },

  async list(userId) {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>(
      `SELECT * FROM scans WHERE user_id = ? ORDER BY created_at DESC`,
      [userId],
    );
    return rows.map(toRecord);
  },

  async get(userId, scanId) {
    const db = await getDb();
    const row = await db.getFirstAsync<Row>(
      `SELECT * FROM scans WHERE user_id = ? AND id = ?`,
      [userId, scanId],
    );
    return row ? toRecord(row) : null;
  },

  async remove(userId, scanId) {
    const db = await getDb();
    const row = await db.getFirstAsync<Row>(
      `SELECT * FROM scans WHERE user_id = ? AND id = ?`,
      [userId, scanId],
    );
    await db.runAsync(`DELETE FROM scans WHERE user_id = ? AND id = ?`, [
      userId,
      scanId,
    ]);
    await deleteImage(row?.image_uri ?? null);
  },

  async clear(userId) {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>(
      `SELECT image_uri FROM scans WHERE user_id = ?`,
      [userId],
    );
    await db.runAsync(`DELETE FROM scans WHERE user_id = ?`, [userId]);
    await Promise.all(rows.map((r) => deleteImage(r.image_uri)));
  },
};
