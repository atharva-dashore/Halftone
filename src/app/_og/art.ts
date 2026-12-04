import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { dotRadius } from "@/lib/brand";

/** Build-time helpers for the generated images (link preview, app icon). Never shipped to the browser. */

const FONT_DIR = join(process.cwd(), "src/app/_og");

export async function loadFonts() {
  const [regular, semibold, mono] = await Promise.all(
    ["Geist-400.ttf", "Geist-600.ttf", "GeistMono-500.ttf"].map((f) => readFile(join(FONT_DIR, f))),
  );
  return [
    { name: "Geist", data: regular!, weight: 400 as const, style: "normal" as const },
    { name: "Geist", data: semibold!, weight: 600 as const, style: "normal" as const },
    { name: "Geist Mono", data: mono!, weight: 500 as const, style: "normal" as const },
  ];
}

export const svgDataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/**
 * A halftone screen as SVG: a grid rotated by `angle` degrees, one round dot per cell sized by
 * `tone(x, y)` (0 = paper, 1 = solid ink) sampled at the cell centre. Same dot law as the shader.
 */
export function halftoneSvg(opts: {
  width: number;
  height: number;
  pitch: number;
  angle: number;
  ink: string;
  paper: string;
  tone: (x: number, y: number) => number;
}): string {
  const { width, height, pitch, ink, paper, tone } = opts;
  const a = (opts.angle * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const cx = width / 2;
  const cy = height / 2;
  const reach = Math.ceil(Math.hypot(width, height) / 2 / pitch) + 1;
  const circles: string[] = [];
  for (let j = -reach; j < reach; j++) {
    for (let i = -reach; i < reach; i++) {
      const gx = (i + 0.5) * pitch;
      const gy = (j + 0.5) * pitch;
      const x = cx + gx * cos - gy * sin;
      const y = cy + gx * sin + gy * cos;
      if (x < -pitch || y < -pitch || x > width + pitch || y > height + pitch) continue;
      const r = dotRadius(tone(Math.min(width, Math.max(0, x)), Math.min(height, Math.max(0, y)))) * pitch;
      if (r > 0.15) circles.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${paper}"/><g fill="${ink}">${circles.join("")}</g></svg>`;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Ink coverage of a lit sphere on a graded backdrop: a full tonal range in one picture. */
export function sphereTone(width: number, height: number) {
  const sx = width * 0.5;
  const sy = height * 0.46;
  const r = Math.min(width, height) * 0.33;
  const lx = sx - r * 0.4;
  const ly = sy - r * 0.45;
  return (x: number, y: number) => {
    const d = Math.hypot(x - sx, y - sy) / r;
    if (d <= 1) {
      const light = Math.hypot(x - lx, y - ly) / (r * 1.45);
      return Math.min(0.97, smooth(Math.min(1, light)) * 0.97);
    }
    // A mid-grey backdrop, darker towards the bottom, so the lit side of the sphere stands out,
    // plus a soft contact shadow under it.
    const shadow = Math.max(0, 1 - Math.hypot((x - sx - r * 0.12) / (r * 1.05), (y - sy - r * 1.02) / (r * 0.2)));
    const backdrop = 0.34 + (y / height) * 0.3;
    return Math.min(0.95, backdrop + smooth(shadow) * 0.4);
  };
}
