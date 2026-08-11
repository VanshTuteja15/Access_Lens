import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { prefsStore } from "./storage";
import type { ContrastStandard } from "./types";

const KEY = "settings.v1";

export interface Settings {
  /** Auto-save each finished Scan to History. */
  saveToHistory: boolean;
  /** Camera flash mode when the scene is dark. */
  autoFlash: boolean;
  /** Threshold the API scores against. */
  contrastStandard: ContrastStandard;
  /** Vibrate when a Scan finishes. */
  scanCompleteAlerts: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  saveToHistory: true,
  autoFlash: false,
  contrastStandard: "AA",
  scanCompleteAlerts: true,
};

export const CONTRAST_STANDARD_LABEL: Record<ContrastStandard, string> = {
  AA: "WCAG AA (4.5:1)",
  AAA: "WCAG AAA (7:1)",
};

interface SettingsState {
  settings: Settings;
  ready: boolean;
  update<K extends keyof Settings>(key: K, value: Settings[K]): void;
}

const SettingsContext = createContext<SettingsState | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const raw = await prefsStore.getItem(KEY);
      if (cancelled) return;
      if (raw) {
        try {
          // Merge over defaults so a new setting doesn't break an old install.
          setSettings({
            ...DEFAULT_SETTINGS,
            ...(JSON.parse(raw) as Settings),
          });
        } catch {
          // Ignore malformed prefs and keep defaults.
        }
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const update = useCallback<SettingsState["update"]>((key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      void prefsStore.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ settings, ready, update }),
    [settings, ready, update],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsState {
  const ctx = useContext(SettingsContext);
  if (!ctx)
    throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}
