import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import type { NextFunction, Request, Response } from "express";

export interface PublicUser {
  id: string;
  email: string;
  displayName: string | null;
}

export interface AuthedRequest extends Request {
  user?: PublicUser;
}

let adminAuth: Auth | null | undefined;

/** Auth is optional in demo/dev so the API still runs without Firebase configured. */
export function isAuthConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID?.trim() &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_PRIVATE_KEY?.trim(),
  );
}

function getAdminAuth(): Auth {
  if (adminAuth === undefined) {
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim().replace(
      /\\n/g,
      "\n",
    );

    if (projectId && clientEmail && privateKey) {
      const app = getApps()[0] ?? initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
      });
      adminAuth = getAuth(app);
    } else {
      adminAuth = null;
    }
  }
  if (!adminAuth) {
    throw new Error(
      "Firebase is not configured. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and " +
        "FIREBASE_PRIVATE_KEY to apps/api/.env — see Project Settings → Service Accounts in the Firebase console.",
    );
  }
  return adminAuth;
}

async function userFromBearer(req: Request): Promise<PublicUser | null> {
  const header = req.header("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    return {
      id: decoded.uid,
      email: decoded.email ?? "",
      displayName: typeof decoded.name === "string" ? decoded.name : null,
    };
  } catch {
    return null;
  }
}

/** Rejects the request unless a valid, unexpired Firebase ID token is present. */
export async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!isAuthConfigured()) {
    res.status(500).json({
      error:
        "Server auth is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY in apps/api/.env and restart the API.",
    });
    return;
  }

  const user = await userFromBearer(req);
  if (!user) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  req.user = user;
  next();
}

/** Attaches the user when a token is present, but never blocks the request. */
export async function optionalAuth(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  if (isAuthConfigured()) {
    const user = await userFromBearer(req);
    if (user) req.user = user;
  }
  next();
}
