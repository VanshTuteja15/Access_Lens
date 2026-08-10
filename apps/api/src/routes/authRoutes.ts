import { Router } from "express";
import { randomUUID } from "node:crypto";
import {
  type AuthedRequest,
  hashPassword,
  isAuthConfigured,
  issueToken,
  requireAuth,
  validateCredentials,
  verifyPassword,
} from "../auth.js";
import {
  findUserByEmail,
  insertUser,
  toPublicUser,
  type UserRow,
} from "../db.js";

export const authRouter = Router();

authRouter.post("/signup", async (req, res) => {
  if (!isAuthConfigured()) {
    res.status(500).json({
      error:
        "Server auth is not configured. Set JWT_SECRET (32+ characters) in apps/api/.env and restart the API.",
    });
    return;
  }

  const parsed = validateCredentials(req.body?.email, req.body?.password);
  if ("error" in parsed) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  if (findUserByEmail(parsed.email)) {
    res
      .status(409)
      .json({ error: "An account with that email already exists." });
    return;
  }

  const displayNameRaw = req.body?.displayName;
  const row: UserRow = {
    id: `usr_${randomUUID().slice(0, 12)}`,
    email: parsed.email,
    email_lower: parsed.email.toLowerCase(),
    password_hash: await hashPassword(parsed.password),
    display_name:
      typeof displayNameRaw === "string" && displayNameRaw.trim()
        ? displayNameRaw.trim().slice(0, 80)
        : null,
    created_at: new Date().toISOString(),
  };

  insertUser(row);
  const { token, expiresAt } = issueToken(row);
  res.status(201).json({ token, expiresAt, user: toPublicUser(row) });
});

authRouter.post("/login", async (req, res) => {
  if (!isAuthConfigured()) {
    res.status(500).json({
      error:
        "Server auth is not configured. Set JWT_SECRET (32+ characters) in apps/api/.env and restart the API.",
    });
    return;
  }

  const email = req.body?.email;
  const password = req.body?.password;
  if (typeof email !== "string" || typeof password !== "string") {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const row = findUserByEmail(email);
  // Always run a comparison so timing does not leak whether the email exists.
  const ok = row
    ? await verifyPassword(password, row.password_hash)
    : await verifyPassword(password, "$2a$12$invalidinvalidinvalidinvalidinv");

  if (!row || !ok) {
    res.status(401).json({ error: "Incorrect email or password." });
    return;
  }

  const { token, expiresAt } = issueToken(row);
  res.json({ token, expiresAt, user: toPublicUser(row) });
});

authRouter.get("/me", requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});
