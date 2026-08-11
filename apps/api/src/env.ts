import dotenv from "dotenv";
import path from "node:path";

/**
 * Two-file environment, loaded in order:
 *
 *   1. `.env`       — committed, non-secret. Lets a fresh clone run immediately.
 *   2. `.env.local`  — gitignored, real credentials. Overrides the above.
 *
 * Import this module before anything that reads `process.env`.
 */
const root = process.cwd();

dotenv.config({ path: path.join(root, ".env") });
dotenv.config({ path: path.join(root, ".env.local"), override: true });
