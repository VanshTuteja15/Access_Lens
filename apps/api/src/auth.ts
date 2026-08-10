import bcrypt from "bcryptjs";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import {
  findUserById,
  type PublicUser,
  toPublicUser,
  type UserRow,
} from "./db.js";

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const BCRYPT_ROUNDS = 12;

/** Auth is optional in demo/dev so the web build still runs without a secret. */
export function isAuthConfigured(): boolean {
  const secret = process.env.JWT_SECRET?.trim();
  return Boolean(secret && secret.length >= 32);
}

function requireSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET is missing or shorter than 32 characters. " +
        "Add a long random value to apps/api/.env — e.g. " +
        `JWT_SECRET=${randomUUID()}${randomUUID()}`,
    );
  }
  return secret;
}

export interface AuthedRequest extends Request {
  user?: PublicUser;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function issueToken(user: UserRow): {
  token: string;
  expiresAt: string;
} {
  const token = jwt.sign({ sub: user.id, email: user.email }, requireSecret(), {
    expiresIn: TOKEN_TTL_SECONDS,
  });
  return {
    token,
    expiresAt: new Date(Date.now() + TOKEN_TTL_SECONDS * 1000).toISOString(),
  };
}

function userFromBearer(req: Request): PublicUser | null {
  const header = req.header("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;

  try {
    const payload = jwt.verify(token, requireSecret()) as { sub?: string };
    if (!payload.sub) return null;
    const row = findUserById(payload.sub);
    return row ? toPublicUser(row) : null;
  } catch {
    return null;
  }
}

/** Rejects the request unless a valid, unexpired bearer token is present. */
export function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!isAuthConfigured()) {
    res.status(500).json({
      error:
        "Server auth is not configured. Set JWT_SECRET (32+ characters) in apps/api/.env and restart the API.",
    });
    return;
  }

  const user = userFromBearer(req);
  if (!user) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  req.user = user;
  next();
}

/** Attaches the user when a token is present, but never blocks the request. */
export function optionalAuth(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
): void {
  if (isAuthConfigured()) {
    const user = userFromBearer(req);
    if (user) req.user = user;
  }
  next();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateCredentials(
  email: unknown,
  password: unknown,
): { email: string; password: string } | { error: string } {
  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return { error: "Enter a valid email address." };
  }
  if (typeof password !== "string" || password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (password.length > 200) {
    return { error: "Password is too long." };
  }
  return { email: email.trim(), password };
}
