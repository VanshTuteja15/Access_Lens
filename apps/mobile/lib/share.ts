import { Platform, Share } from "react-native";
import { copyToClipboard } from "./clipboard";

export type ShareOutcome = "shared" | "dismissed" | "copied" | "failed";

interface WebNavigator {
  share?: (data: { title?: string; text?: string }) => Promise<void>;
}

/**
 * Share plain text through whatever the platform offers.
 *
 * Android/iOS get the native share sheet. On web, `React Native`'s Share is a
 * no-op, so this uses the Web Share API where the browser supports it and
 * quietly falls back to the clipboard where it doesn't — which is most desktop
 * browsers.
 */
export async function shareText(
  title: string,
  text: string,
): Promise<ShareOutcome> {
  if (Platform.OS === "web") {
    const nav =
      typeof navigator !== "undefined"
        ? (navigator as WebNavigator)
        : undefined;

    if (nav?.share) {
      try {
        await nav.share({ title, text });
        return "shared";
      } catch (err) {
        // The user cancelling the sheet rejects with AbortError — not a failure.
        if (err instanceof Error && err.name === "AbortError")
          return "dismissed";
      }
    }
    return (await copyToClipboard(text)) ? "copied" : "failed";
  }

  try {
    const result = await Share.share({ title, message: text });
    return result.action === Share.dismissedAction ? "dismissed" : "shared";
  } catch (err) {
    console.warn("[Design Lens] Share failed", err);
    return "failed";
  }
}
