import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";

/**
 * On-disk SQLite database for accounts.
 *
 * Lives in `apps/api/data/` (gitignored). WAL mode so reads never block the
 * analyze pipeline while a write is in flight.
 */
const dataDir = path.resolve(process.cwd(), "data");
mkdirSync(dataDir, { recursive: true });

export const db = new Database(path.join(dataDir, "designlens.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    email         TEXT NOT NULL,
    email_lower   TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name  TEXT,
    created_at    TEXT NOT NULL
  );
`);

export interface UserRow {
  id: string;
  email: string;
  email_lower: string;
  password_hash: string;
  display_name: string | null;
  created_at: string;
}

export interface PublicUser {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at,
  };
}

export function findUserByEmail(email: string): UserRow | undefined {
  return db
    .prepare("SELECT * FROM users WHERE email_lower = ?")
    .get(email.trim().toLowerCase()) as UserRow | undefined;
}

export function findUserById(id: string): UserRow | undefined {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as
    | UserRow
    | undefined;
}

export function insertUser(row: UserRow): void {
  db.prepare(
    `INSERT INTO users (id, email, email_lower, password_hash, display_name, created_at)
     VALUES (@id, @email, @email_lower, @password_hash, @display_name, @created_at)`,
  ).run(row);
}
