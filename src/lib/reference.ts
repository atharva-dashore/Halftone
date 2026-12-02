let sphere: HTMLCanvasElement | null = null;

/**
 * A shaded sphere on a soft gradient: a full tonal range in one picture. Preset thumbnails
 * use it before the user has opened a photo.
 */
export function referenceSphere(): HTMLCanvasElement {
  if (sphere) return sphere;
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, "#f4f2ee");
  bg.addColorStop(1, "#8d8a85");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.47;
  const r = size * 0.33;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.15, cy + r * 1.02, r * 0.95, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const g = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.05, cx, cy, r * 1.05);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.45, "#9a9792");
  g.addColorStop(1, "#151413");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  sphere = c;
  return c;
}
