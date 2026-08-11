import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./auth";
import { historyStore } from "./history";
import type { ScanRecord } from "./history/types";
import type { Report, ScanSession } from "./types";

interface ScansState {
  /** The Scan just produced, before (or regardless of) being saved. */
  current: ScanSession | null;
  setCurrent(session: ScanSession | null): void;
  /** Saved Scans for the signed-in user, newest first. */
  records: ScanRecord[];
  loading: boolean;
  save(report: Report, imageUri: string | null): Promise<void>;
  remove(scanId: string): Promise<void>;
  /** Deletes several Scans in one pass, for History's multi-select mode. */
  removeMany(scanIds: string[]): Promise<void>;
  clearAll(): Promise<void>;
  refresh(): Promise<void>;
  /** Resolves a report id from the live session first, then from History. */
  find(scanId: string): ScanSession | null;
  isSaved(scanId: string): boolean;
}

const ScansContext = createContext<ScansState | null>(null);

export function ScansProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [current, setCurrent] = useState<ScanSession | null>(null);
  const [records, setRecords] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) {
      setRecords([]);
      return;
    }
    setLoading(true);
    try {
      await historyStore.init();
      setRecords(await historyStore.list(userId));
    } catch (err) {
      console.warn("[Design Lens] Could not load history", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Reload History when the signed-in user changes, and drop the previous
  // user's in-memory Scan so it can't leak across accounts.
  useEffect(() => {
    setCurrent(null);
    void refresh();
  }, [refresh]);

  const save = useCallback(
    async (report: Report, imageUri: string | null) => {
      if (!userId) return;
      await historyStore.init();
      const record = await historyStore.save(userId, report, imageUri);
      setRecords((prev) => [record, ...prev.filter((r) => r.id !== record.id)]);
    },
    [userId],
  );

  const remove = useCallback(
    async (scanId: string) => {
      if (!userId) return;
      await historyStore.remove(userId, scanId);
      setRecords((prev) => prev.filter((r) => r.id !== scanId));
    },
    [userId],
  );

  const removeMany = useCallback(
    async (scanIds: string[]) => {
      if (!userId || scanIds.length === 0) return;
      // Delete in parallel, then update state once so the list doesn't
      // re-render per row.
      await Promise.all(scanIds.map((id) => historyStore.remove(userId, id)));
      const gone = new Set(scanIds);
      setRecords((prev) => prev.filter((r) => !gone.has(r.id)));
    },
    [userId],
  );

  const clearAll = useCallback(async () => {
    if (!userId) return;
    await historyStore.clear(userId);
    setRecords([]);
  }, [userId]);

  const find = useCallback(
    (scanId: string): ScanSession | null => {
      if (current?.report.id === scanId) return current;
      const record = records.find((r) => r.id === scanId);
      if (!record) return null;
      // Saved scans have no full-resolution image — only the Report's
      // square-cropped thumbnail, which would misplace a region highlight.
      // Screens fall back to `report.thumbnail` for plain display.
      return { report: record.report, localImageUri: "" };
    },
    [current, records],
  );

  const isSaved = useCallback(
    (scanId: string) => records.some((r) => r.id === scanId),
    [records],
  );

  const value = useMemo<ScansState>(
    () => ({
      current,
      setCurrent,
      records,
      loading,
      save,
      remove,
      removeMany,
      clearAll,
      refresh,
      find,
      isSaved,
    }),
    [
      current,
      records,
      loading,
      save,
      remove,
      removeMany,
      clearAll,
      refresh,
      find,
      isSaved,
    ],
  );

  return (
    <ScansContext.Provider value={value}>{children}</ScansContext.Provider>
  );
}

export function useScans(): ScansState {
  const ctx = useContext(ScansContext);
  if (!ctx) throw new Error("useScans must be used inside <ScansProvider>");
  return ctx;
}
