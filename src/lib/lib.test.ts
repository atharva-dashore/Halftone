import { describe, expect, it } from "vitest";
import { ImageLoadError, loadImageFile } from "./load-image";
import { clampZoom, MAX_ZOOM, MIN_ZOOM, stepZoom } from "./zoom";
import { dotRadius, LOGO_DOTS } from "./brand";

describe("loadImageFile validation", () => {
  it("rejects unsupported types before decoding", async () => {
    const gif = new Blob(["GIF89a"], { type: "image/gif" });
    await expect(loadImageFile(gif, "anim.gif")).rejects.toBeInstanceOf(ImageLoadError);
    await expect(loadImageFile(new Blob(["x"]), "notes.txt")).rejects.toThrow(/isn't supported/);
  });

  it("rejects files over 60 MB", async () => {
    const huge = { type: "image/jpeg", size: 61 * 1024 * 1024 } as Blob;
    await expect(loadImageFile(huge, "huge.jpg")).rejects.toThrow(/over 60 MB/);
  });

  it("falls back to the file extension when the browser reports no type", async () => {
    // Passes type validation, then fails to decode (no createImageBitmap in Node): a decode error, not a type error.
    await expect(loadImageFile(new Blob(["not really a png"]), "photo.PNG")).rejects.toThrow(/couldn't be read/);
  });
});

describe("zoom steps", () => {
  it("steps to the next preset level in each direction", () => {
    expect(stepZoom(1, 1)).toBe(1.5);
    expect(stepZoom(1, -1)).toBe(0.67);
    expect(stepZoom(0.3, 1)).toBe(0.33);
  });

  it("stays put at the ends of the range", () => {
    expect(stepZoom(8, 1)).toBe(8);
    expect(stepZoom(0.05, -1)).toBe(0.05);
  });

  it("clamps to the allowed range", () => {
    expect(clampZoom(100)).toBe(MAX_ZOOM);
    expect(clampZoom(0)).toBe(MIN_ZOOM);
  });
});

describe("brand geometry", () => {
  it("dot area tracks ink coverage until dots touch, then fills the cell", () => {
    expect(dotRadius(0)).toBe(0);
    expect(Math.PI * dotRadius(0.5) ** 2).toBeCloseTo(0.5);
    expect(dotRadius(0.7854)).toBeCloseTo(0.5, 3);
    expect(dotRadius(1)).toBeCloseTo(Math.SQRT1_2);
  });

  it("logo mark is a 5x5 grid that shrinks along the diagonal", () => {
    expect(LOGO_DOTS).toHaveLength(25);
    expect(LOGO_DOTS[0]!.r).toBeGreaterThan(LOGO_DOTS[24]!.r);
  });
});
