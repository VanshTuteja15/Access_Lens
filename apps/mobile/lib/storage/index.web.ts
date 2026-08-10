import type { KeyValueStore } from "./types";

/**
 * expo-secure-store has no browser implementation. The web build is a dev
 * preview, so localStorage stands in — note this is not encrypted at rest.
 */
function makeStore(prefix: string): KeyValueStore {
  return {
    async getItem(key) {
      if (typeof localStorage === "undefined") return null;
      return localStorage.getItem(prefix + key);
    },
    async setItem(key, value) {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(prefix + key, value);
    },
    async removeItem(key) {
      if (typeof localStorage === "undefined") return;
      localStorage.removeItem(prefix + key);
    },
  };
}

export const secureStore = makeStore("designlens.secure.");
export const prefsStore = makeStore("designlens.prefs.");
