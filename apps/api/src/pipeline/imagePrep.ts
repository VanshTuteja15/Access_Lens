import sharp from "sharp";

/**
 * Image preparation for the vision calls.
 *
 * Kept apart from `visionClient` on purpose: sharp is a native binary, and
 * pulling it into the HTTP client would force every test that touches the
 * explainer to load it too. The explainer's merge logic is pure and should be
 * testable without image tooling present.
 */
export async function prepareImage(
  buffer: Buffer,
  maxEdge = Number(process.env.LLAMA_MAX_IMAGE_EDGE ?? 1024),
): Promise<Buffer> {
  return sharp(buffer)
    .rotate()
    .resize({
      width: maxEdge,
      height: maxEdge,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 75 })
    .toBuffer();
}

export async function imageDataUrl(buffer: Buffer): Promise<string> {
  const prepared = await prepareImage(buffer);
  return `data:image/jpeg;base64,${prepared.toString("base64")}`;
}
