/** Brand geometry shared by the in-app logo, the link-preview image and the app icons. */

export const BRAND = {
  name: "Halftone Studio",
  tagline: "Turn a photograph into a print-ready dot screen.",
  description:
    "Turn photographs into halftone artwork in your browser. Live dot patterns, presets and high-resolution export. Your images never leave your device.",
  ground: "#141312",
  ink: "#edeae4",
  muted: "#a29e96",
  amber: "#f2a23a",
  paper: "#f3efe6",
  paperInk: "#16130f",
} as const;

export type Dot = { cx: number; cy: number; r: number };

/** The logo mark: a 5x5 dot grid on a 20x20 box, grading from solid to fine along the diagonal. */
export const LOGO_DOTS: readonly Dot[] = Array.from({ length: 25 }, (_, k) => {
  const i = k % 5;
  const j = Math.floor(k / 5);
  return { cx: 2 + i * 4, cy: 2 + j * 4, r: 1.95 - ((i + j) / 8) * 1.6 };
});

/** Radius (in cell units) of a round dot covering `ink` (0..1) of its cell; matches the shader. */
export function dotRadius(ink: number): number {
  const d = Math.min(1, Math.max(0, ink));
  return d < 0.7854 ? Math.sqrt(d / Math.PI) : 0.5 + ((d - 0.7854) / 0.2146) * (0.70711 - 0.5);
}

/** SVG markup for the logo mark, for contexts without React DOM (image generation). */
export function logoMarkSvg(size: number, color: string = BRAND.amber): string {
  const circles = LOGO_DOTS.map((d) => `<circle cx="${d.cx}" cy="${d.cy}" r="${d.r.toFixed(3)}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 20 20" fill="${color}">${circles}</svg>`;
}
