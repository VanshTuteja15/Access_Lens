/**
 * Metro picks `index.native.ts` (expo-sqlite) or `index.web.ts` (localStorage)
 * at bundle time. TypeScript has no notion of that resolution, so the shared
 * surface is declared here and each implementation is type-checked separately
 * against `HistoryStore`.
 */
import type { HistoryStore } from "./types";

export declare const historyStore: HistoryStore;
export type { HistoryStore, ScanRecord } from "./types";
