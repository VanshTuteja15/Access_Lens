import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
// @ts-expect-error — getReactNativePersistence exists at runtime (Metro resolves the
// package's "react-native" export condition) but the `firebase` wrapper's exports map
// resolves `types` before that condition, so tsc can't see it. Known firebase-js-sdk gap.
// prettier-ignore — the directive above only suppresses the next line, so this
// import has to stay on one line or the error escapes onto the specifier.
// prettier-ignore
import { getReactNativePersistence, initializeAuth, getAuth, type Auth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

if (!config.apiKey || !config.projectId) {
  console.warn(
    "[Design Lens] EXPO_PUBLIC_FIREBASE_* vars are not set — sign-in and History will not work. " +
      "Add them to apps/mobile/.env.",
  );
}

const app = getApps().length ? getApp() : initializeApp(config);

// React Native has no browser `window`, so Firebase Auth needs an explicit
// AsyncStorage-backed persistence layer instead of the default one.
export const auth: Auth =
  Platform.OS === "web"
    ? getAuth(app)
    : initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });

export const db = getFirestore(app);
