import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import * as api from "./api";
import { secureStore } from "./storage";
import type { AuthUser } from "./types";

const TOKEN_KEY = "auth.token";
const USER_KEY = "auth.user";

interface AuthState {
  /** True until the stored session has been read from disk. */
  loading: boolean;
  user: AuthUser | null;
  token: string | null;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, displayName?: string): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const persist = useCallback(
    async (nextToken: string, nextUser: AuthUser) => {
      setToken(nextToken);
      setUser(nextUser);
      await secureStore.setItem(TOKEN_KEY, nextToken);
      await secureStore.setItem(USER_KEY, JSON.stringify(nextUser));
    },
    [],
  );

  const clear = useCallback(async () => {
    setToken(null);
    setUser(null);
    await secureStore.removeItem(TOKEN_KEY);
    await secureStore.removeItem(USER_KEY);
  }, []);

  // Restore the session on launch. The cached user renders immediately; the
  // token is then revalidated so a revoked or expired session signs out.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const storedToken = await secureStore.getItem(TOKEN_KEY);
      const storedUser = await secureStore.getItem(USER_KEY);
      if (cancelled) return;

      if (!storedToken) {
        setLoading(false);
        return;
      }

      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser) as AuthUser);
          setToken(storedToken);
        } catch {
          // Corrupt cache — the /auth/me call below decides.
        }
      }
      setLoading(false);

      try {
        const fresh = await api.fetchMe(storedToken);
        if (!cancelled) await persist(storedToken, fresh);
      } catch (err) {
        // Only sign out on an explicit rejection. A network failure means the
        // API is unreachable, not that the session is invalid.
        const status = (err as { status?: number }).status;
        if (!cancelled && (status === 401 || status === 403)) {
          await clear();
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [persist, clear]);

  const value = useMemo<AuthState>(
    () => ({
      loading,
      user,
      token,
      async signIn(email, password) {
        const res = await api.signIn(email, password);
        await persist(res.token, res.user);
      },
      async signUp(email, password, displayName) {
        const res = await api.signUp(email, password, displayName);
        await persist(res.token, res.user);
      },
      signOut: clear,
    }),
    [loading, user, token, persist, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
