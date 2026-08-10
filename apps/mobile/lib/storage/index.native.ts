import * as SecureStore from "expo-secure-store";
import type { KeyValueStore } from "./types";

/** Keychain / Android Keystore — the auth token never touches plain storage. */
export const secureStore: KeyValueStore = {
  async getItem(key) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async setItem(key, value) {
    await SecureStore.setItemAsync(key, value);
  },
  async removeItem(key) {
    await SecureStore.deleteItemAsync(key);
  },
};

/** Non-sensitive preferences share the same backend on device. */
export const prefsStore: KeyValueStore = secureStore;
