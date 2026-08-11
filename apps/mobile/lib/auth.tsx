import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onIdTokenChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { auth } from "./firebase";
import type { AuthUser } from "./types";

interface AuthState {
  /** True until the initial auth state has been resolved. */
  loading: boolean;
  user: AuthUser | null;
  token: string | null;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, displayName?: string): Promise<void>;
  signOut(): Promise<void>;
  resetPassword(oldPassword: string, newPassword: string): Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

function toAuthUser(user: User): AuthUser {
  return {
    id: user.uid,
    email: user.email ?? "",
    displayName: user.displayName,
    createdAt: user.metadata.creationTime ?? new Date().toISOString(),
  };
}

function friendlyError(err: unknown, fallback: string): Error {
  const message = err instanceof Error ? err.message : fallback;
  // Firebase errors read like "Firebase: Error (auth/invalid-credential)." — strip the wrapper.
  const match = /auth\/([a-z-]+)/.exec(message);
  if (!match) return new Error(message);
  const messages: Record<string, string> = {
    "invalid-credential": "Incorrect email or password.",
    "email-already-in-use": "An account with that email already exists.",
    "invalid-email": "Enter a valid email address.",
    "weak-password": "Password must be at least 8 characters and include a special character.",
    "too-many-requests": "Too many attempts. Try again in a moment.",
    "requires-recent-login": "Please sign out and sign back in, then try again.",
  };
  return new Error(messages[match[1]] ?? message);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Fires on sign-in/out and whenever Firebase silently refreshes the ID
    // token, so `token` always reflects a currently-valid credential.
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      if (cancelled) return;
      if (!firebaseUser) {
        setUser(null);
        setToken(null);
        setLoading(false);
        return;
      }
      const idToken = await firebaseUser.getIdToken();
      if (cancelled) return;
      setUser(toAuthUser(firebaseUser));
      setToken(idToken);
      setLoading(false);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      throw friendlyError(err, "Sign in failed");
    }
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName?: string) => {
      try {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
        if (displayName) {
          await updateProfile(credential.user, { displayName });
          // updateProfile mutates the user object locally but — unlike
          // sign-in/out or a token refresh — doesn't re-fire
          // onIdTokenChanged, so the listener's earlier snapshot (captured
          // with displayName: null right after account creation) would
          // otherwise stick around until the next silent token refresh.
          setUser(toAuthUser(credential.user));
        }
      } catch (err) {
        throw friendlyError(err, "Sign up failed");
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  // Simple direct reset: test accounts use throwaway emails that can't
  // receive real mail, so this sets the password on the current session
  // instead of the usual email-link flow. Swap to sendPasswordResetEmail
  // once accounts use real inboxes. The old password is verified via
  // Firebase re-authentication before the new one is set.
  const resetPassword = useCallback(async (oldPassword: string, newPassword: string) => {
    const current = auth.currentUser;
    if (!current?.email) throw new Error("You must be signed in to reset your password.");
    try {
      const credential = EmailAuthProvider.credential(current.email, oldPassword);
      await reauthenticateWithCredential(current, credential);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (/auth\/(invalid-credential|wrong-password)/.test(message)) {
        throw new Error("Your current password is incorrect.");
      }
      throw friendlyError(err, "Couldn't verify current password");
    }
    try {
      await updatePassword(current, newPassword);
    } catch (err) {
      throw friendlyError(err, "Couldn't reset password");
    }
  }, []);

  const value = useMemo<AuthState>(
    () => ({ loading, user, token, signIn, signUp, signOut, resetPassword }),
    [loading, user, token, signIn, signUp, signOut, resetPassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
