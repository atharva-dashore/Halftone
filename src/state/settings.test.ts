import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  hexToRgb01,
  LIMITS,
  pxToSpacing,
  sanitizeSettings,
  settingsEqual,
  spacingPxRange,
  spacingToPx,
} from "./settings";
import { PRESETS, presetSettings } from "./presets";
import { exportDimensions, suggestFilename } from "@/engine/export";

describe("sanitizeSettings", () => {
  it("returns defaults for garbage", () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings("nope")).toEqual(DEFAULT_SETTINGS);
  });

  it("clamps numbers and rejects bad values", () => {
    const s = sanitizeSettings({ dotSize: 99, angle: -20, contrast: Number.NaN, pattern: "star", fg: "red", bg: "#ABCDEF" });
    expect(s.dotSize).toBe(LIMITS.dotSize.max);
    expect(s.angle).toBe(LIMITS.angle.min);
    expect(s.contrast).toBe(DEFAULT_SETTINGS.contrast);
    expect(s.pattern).toBe(DEFAULT_SETTINGS.pattern);
    expect(s.fg).toBe(DEFAULT_SETTINGS.fg);
    expect(s.bg).toBe("#abcdef");
  });
});

describe("spacing units", () => {
  it("round-trips between relative spacing and image px", () => {
    expect(pxToSpacing(spacingToPx(0.01, 3000), 3000)).toBeCloseTo(0.01);
  });

  it("never goes below 2px", () => {
    expect(spacingToPx(0.0025, 200)).toBe(2);
  });

  it("gives a usable slider range for tiny images", () => {
    const r = spacingPxRange(100);
    expect(r.max).toBeGreaterThan(r.min);
  });
});

describe("presets", () => {
  it("have unique ids and are all distinct looks", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    const looks = PRESETS.map(presetSettings);
    for (let i = 0; i < looks.length; i++)
      for (let j = i + 1; j < looks.length; j++) expect(settingsEqual(looks[i]!, looks[j]!)).toBe(false);
  });

  it("produce valid settings", () => {
    for (const p of PRESETS) expect(sanitizeSettings(presetSettings(p))).toEqual(presetSettings(p));
  });
});

describe("helpers", () => {
  it("parses hex colours", () => {
    expect(hexToRgb01("#ff8000")).toEqual([1, 128 / 255, 0]);
  });

  it("computes export dimensions", () => {
    expect(exportDimensions(2400, 1600, 2)).toEqual({ width: 4800, height: 3200, megapixels: 15.36 });
  });

  it("suggests safe file names", () => {
    expect(suggestFilename("IMG_2041.jpeg")).toBe("IMG_2041-halftone");
    expect(suggestFilename("../??.png")).toBe("artwork-halftone");
  });
});
