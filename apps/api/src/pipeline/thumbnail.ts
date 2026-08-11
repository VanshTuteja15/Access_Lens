import sharp from "sharp";

/** Rendered at 56–64pt in History and the Report header; 2x covers density. */
const THUMB_EDGE = 128;

/**
 * A small square JPEG data URL for the Report.
 *
 * The full image is deliberately discarded server-side, but History still
 * needs something to show. Firebase Storage requires the paid Blaze plan, so
 * a thumbnail this size (a few KB) rides along inside the Firestore document
 * instead — well under the 1 MB per-document limit, free, and it syncs across
 * devices where a local file path would not.
 *
 * Returns null rather than throwing: a missing thumbnail must never fail a scan.
 */
export async function buildThumbnail(buffer: Buffer): Promise<string | null> {
  try {
    const jpeg = await sharp(buffer)
      .rotate()
      .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "cover" })
      .jpeg({ quality: 62, mozjpeg: true })
      .toBuffer();

    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch (err) {
    console.warn("[Design Lens] Could not build thumbnail", err);
    return null;
  }
}
