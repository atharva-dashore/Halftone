export const PATTERNS = ["circle", "square", "diamond", "line"] as const;
export type Pattern = (typeof PATTERNS)[number];

export const PATTERN_LABELS: Record<Pattern, string> = {
  circle: "Circle",
  square: "Square",
  diamond: "Diamond",
  line: "Line",
};

/**
 * Every visual parameter of the artwork. One plain object, so presets, undo snapshots
 * and persistence are all just copies of it.
 *
 * `spacing` is stored relative to the image's long edge, so a preset looks the same on
 * a 600px photo and a 6000px one. The UI shows it in the current image's pixels.
 */
export type Settings = {
  pattern: Pattern;
  dotSize: number; // multiplier, 0.2 to 1.5
  spacing: number; // cell size as a fraction of the long edge
  angle: number; // degrees, 0 to 90
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  grayscale: boolean; // true: solid ink dots; false: dots keep the photo's colour
  invert: boolean;
  fg: string; // #rrggbb
  bg: string; // #rrggbb
};

export const DEFAULT_SETTINGS: Settings = {
  pattern: "circle",
  dotSize: 1,
  spacing: 0.0085,
  angle: 45,
  brightness: 0,
  contrast: 0,
  grayscale: true,
  invert: false,
  fg: "#16130f",
  bg: "#f3efe6",
};

export const LIMITS = {
  dotSize: { min: 0.2, max: 1.5, step: 0.01 },
  spacing: { min: 0.0025, max: 0.05 },
  angle: { min: 0, max: 90, step: 1 },
  brightness: { min: -100, max: 100, step: 1 },
  contrast: { min: -100, max: 100, step: 1 },
} as const;

/** Smallest dot pitch we allow, in image px, whatever the image size. */
export const MIN_SPACING_PX = 2;

const HEX = /^#[0-9a-f]{6}$/i;

const clamp = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min;

/** Coerces unknown input (e.g. from localStorage) into valid settings. */
export function sanitizeSettings(input: unknown): Settings {
  const s = (typeof input === "object" && input !== null ? input : {}) as Partial<Record<keyof Settings, unknown>>;
  const d = DEFAULT_SETTINGS;
  const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
  const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
  const hex = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : fallback);

  return {
    pattern: PATTERNS.includes(s.pattern as Pattern) ? (s.pattern as Pattern) : d.pattern,
    dotSize: clamp(num(s.dotSize, d.dotSize), LIMITS.dotSize.min, LIMITS.dotSize.max),
    spacing: clamp(num(s.spacing, d.spacing), LIMITS.spacing.min, LIMITS.spacing.max),
    angle: clamp(num(s.angle, d.angle), LIMITS.angle.min, LIMITS.angle.max),
    brightness: clamp(num(s.brightness, d.brightness), LIMITS.brightness.min, LIMITS.brightness.max),
    contrast: clamp(num(s.contrast, d.contrast), LIMITS.contrast.min, LIMITS.contrast.max),
    grayscale: bool(s.grayscale, d.grayscale),
    invert: bool(s.invert, d.invert),
    fg: hex(s.fg, d.fg),
    bg: hex(s.bg, d.bg),
  };
}

export function settingsEqual(a: Settings, b: Settings): boolean {
  return (Object.keys(a) as (keyof Settings)[]).every((k) => a[k] === b[k]);
}

/** Spacing in image px for an image whose long edge is `longEdge`. */
export function spacingToPx(spacing: number, longEdge: number): number {
  return Math.max(MIN_SPACING_PX, spacing * longEdge);
}

export function pxToSpacing(px: number, longEdge: number): number {
  return clamp(px / longEdge, LIMITS.spacing.min, LIMITS.spacing.max);
}

/** Spacing slider range, in image px, for a given image. */
export function spacingPxRange(longEdge: number) {
  return {
    min: Math.max(MIN_SPACING_PX, Math.round(LIMITS.spacing.min * longEdge)),
    max: Math.max(MIN_SPACING_PX + 1, Math.round(LIMITS.spacing.max * longEdge)),
  };
}

/** The one way a pixel measurement is shown, so the slider and proof bar always agree. */
export function formatPx(px: number): string {
  return px < 10 ? px.toFixed(1) : `${Math.round(px)}`;
}

export function hexToRgb01(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
