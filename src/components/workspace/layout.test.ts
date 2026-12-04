import { describe, expect, it } from "vitest";
import { canPan, fitScale, layoutImage, visibleCenter, zoomAround, type Viewport } from "./layout";

const view: Viewport = { w: 1000, h: 800, coveredBottom: 0 };
const image = { width: 2000, height: 1000 };

describe("image layout", () => {
  it("fits the image inside the padded container and centres it", () => {
    const rect = layoutImage(view, image, "fit", { x: 0, y: 0 });
    expect(rect.scale).toBeCloseTo(fitScale(view, image));
    expect(rect.w).toBeLessThanOrEqual(view.w);
    expect(rect.x).toBeCloseTo((view.w - rect.w) / 2);
    expect(canPan(view, rect)).toBe(false);
  });

  it("fits above the part of the screen the open sheet covers", () => {
    const covered = { ...view, coveredBottom: 400 };
    const rect = layoutImage(covered, image, "fit", { x: 0, y: 0 });
    expect(rect.y + rect.h).toBeLessThanOrEqual(covered.h - covered.coveredBottom);
    expect(visibleCenter(covered).y).toBe(200);
  });

  it("keeps the point under the cursor still when zooming", () => {
    const rect = layoutImage(view, image, "fit", { x: 0, y: 0 });
    const cursor = { x: 700, y: 300 };
    const before = { x: (cursor.x - rect.x) / rect.scale, y: (cursor.y - rect.y) / rect.scale };
    const next = zoomAround(view, image, rect, rect.scale * 3, cursor.x, cursor.y);
    const after = layoutImage(view, image, next.zoom, next.pan);
    expect((cursor.x - after.x) / after.scale).toBeCloseTo(before.x);
    expect((cursor.y - after.y) / after.scale).toBeCloseTo(before.y);
    expect(canPan(view, after)).toBe(true);
  });

  it("keeps the anchor still with the sheet open too", () => {
    const covered = { ...view, coveredBottom: 300 };
    const rect = layoutImage(covered, image, "fit", { x: 0, y: 0 });
    const c = visibleCenter(covered);
    const next = zoomAround(covered, image, rect, 1, c.x, c.y);
    const after = layoutImage(covered, image, next.zoom, next.pan);
    expect((c.y - after.y) / after.scale).toBeCloseTo((c.y - rect.y) / rect.scale);
  });

  it("clamps zoom to the allowed range", () => {
    const rect = layoutImage(view, image, "fit", { x: 0, y: 0 });
    expect(zoomAround(view, image, rect, 1000, 0, 0).zoom).toBe(8);
  });
});
