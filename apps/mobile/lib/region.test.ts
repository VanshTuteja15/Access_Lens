import { describe, expect, it } from "vitest";
import { describeRegion, regionOverlayStyle } from "./region";

describe("describeRegion", () => {
  // The highlight box is meaningless to a screen-reader user, so the same
  // information has to exist as text.
  it.each([
    ["top left", { x: 0.05, y: 0.05, w: 0.2, h: 0.1 }],
    ["bottom right", { x: 0.8, y: 0.85, w: 0.15, h: 0.1 }],
    ["top right", { x: 0.85, y: 0.02, w: 0.1, h: 0.08 }],
    ["bottom left", { x: 0.02, y: 0.9, w: 0.1, h: 0.05 }],
  ])("places a region in %s", (place, region) => {
    expect(describeRegion(region)).toContain(`the ${place}`);
  });

  it("calls a centred region the centre", () => {
    expect(describeRegion({ x: 0.4, y: 0.4, w: 0.2, h: 0.2 })).toContain(
      "the centre",
    );
  });

  it("reports the region's size as a percentage", () => {
    const described = describeRegion({ x: 0.1, y: 0.1, w: 0.4, h: 0.05 });
    expect(described).toContain("40% of its width");
    expect(described).toContain("5% of its height");
  });
});

describe("regionOverlayStyle", () => {
  it("converts normalised coordinates to percentages", () => {
    const style = regionOverlayStyle({ x: 0.25, y: 0.5, w: 0.5, h: 0.1 });
    expect(style.left).toBe("25%");
    expect(style.top).toBe("50%");
    expect(style.width).toBe("50%");
  });

  // A hairline detection would otherwise render as an invisible box.
  it("gives a minimum height to very thin regions", () => {
    expect(regionOverlayStyle({ x: 0, y: 0, w: 0.5, h: 0.001 }).height).toBe(
      "1.5%",
    );
  });

  it("clamps coordinates that fall outside the image", () => {
    const style = regionOverlayStyle({ x: 1.5, y: -0.2, w: 2, h: 0.5 });
    expect(style.left).toBe("100%");
    expect(style.top).toBe("0%");
    expect(style.width).toBe("100%");
  });
});
