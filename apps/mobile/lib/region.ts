import type { Region } from "./types";

/**
 * Describe where a region sits in the image, in words.
 *
 * The Issue Detail screen draws a highlight box over the scan, but a visual
 * highlight alone is useless to a screen-reader user — and this is an
 * accessibility product, so the spec requires the location be conveyed as
 * text too. Regions are normalised 0–1, so the wording is resolution-independent.
 */
export function describeRegion(region: Region): string {
  const centreX = region.x + region.w / 2;
  const centreY = region.y + region.h / 2;

  const vertical =
    centreY < 0.33 ? "top" : centreY < 0.66 ? "middle" : "bottom";
  const horizontal =
    centreX < 0.33 ? "left" : centreX < 0.66 ? "centre" : "right";

  const place =
    vertical === "middle" && horizontal === "centre"
      ? "the centre"
      : horizontal === "centre"
        ? `the ${vertical} centre`
        : `the ${vertical} ${horizontal}`;

  const widthPct = Math.round(region.w * 100);
  const heightPct = Math.round(region.h * 100);

  return `Highlighted area is in ${place} of the image, about ${widthPct}% of its width and ${heightPct}% of its height.`;
}

/** Percentage-based box styles for overlaying a highlight on a rendered image. */
export function regionOverlayStyle(region: Region): {
  left: `${number}%`;
  top: `${number}%`;
  width: `${number}%`;
  height: `${number}%`;
} {
  const pct = (n: number) => `${Math.max(0, Math.min(100, n * 100))}%` as const;
  return {
    left: pct(region.x) as `${number}%`,
    top: pct(region.y) as `${number}%`,
    // Guarantee a visible box even when a detection is a hairline.
    width: pct(Math.max(region.w, 0.02)) as `${number}%`,
    height: pct(Math.max(region.h, 0.015)) as `${number}%`,
  };
}
