import * as Clipboard from "expo-clipboard";

/**
 * Copy text to the system clipboard.
 *
 * expo-clipboard covers Android, iOS and web, but the browser's async
 * Clipboard API rejects when the document isn't focused or the page isn't
 * served over a secure origin — so callers get a boolean rather than an
 * exception and can show an honest confirmation either way.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch (err) {
    console.warn("[Design Lens] Clipboard write failed", err);
    return false;
  }
}
