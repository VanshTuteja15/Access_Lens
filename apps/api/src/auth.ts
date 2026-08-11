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

/**
 * Verifying an ID token only needs the project id.
 *
 * `verifyIdToken` checks the token's signature against Google's *public*
 * certificates and matches its `aud`/`iss` claims to the project — none of
 * which requires a service account. Admin credentials are only needed for
 * privileged operations (minting tokens, reading Firestore as admin), which
 * this API never performs. That means the public `FIREBASE_PROJECT_ID` from
 * the committed `.env` is enough for a fresh clone to authenticate.
 */
export function isAuthConfigured(): boolean {
  return Boolean(process.env.FIREBASE_PROJECT_ID?.trim());
}

/** True when a service account is also present, unlocking privileged calls. */
export function hasServiceAccount(): boolean {
  return Boolean(
    process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
    process.env.FIREBASE_PRIVATE_KEY?.trim(),
  );
}

function getAdminAuth(): Auth {
  if (adminAuth === undefined) {
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
    // .env files store the PEM on one line with literal "\n" escapes.
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim().replace(
      /\\n/g,
      "\n",
    );

    if (!projectId) {
      adminAuth = null;
    } else {
      const existing = getApps()[0];
      const app =
        existing ??
        initializeApp(
          clientEmail && privateKey
            ? {
                credential: cert({ projectId, clientEmail, privateKey }),
                projectId,
              }
            : { projectId },
        );
      adminAuth = getAuth(app);
    }
  }
  if (!adminAuth) {
    throw new Error(
      "FIREBASE_PROJECT_ID is not set. It lives in the committed apps/api/.env — " +
        "restore it, or copy the project id from the Firebase console.",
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
        "Server auth is not configured. Set FIREBASE_PROJECT_ID in apps/api/.env and restart the API.",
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
