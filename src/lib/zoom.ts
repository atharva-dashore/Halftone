/** Zoom is CSS px per image px. */
export const MIN_ZOOM = 0.02;
export const MAX_ZOOM = 8;

const STEPS = [0.05, 0.1, 0.17, 0.25, 0.33, 0.5, 0.67, 1, 1.5, 2, 3, 4, 6, 8];

export const clampZoom = (scale: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));

/** The next preset zoom level above (+1) or below (-1) `scale`, or `scale` itself at the ends. */
export function stepZoom(scale: number, direction: 1 | -1): number {
  const next = direction > 0 ? STEPS.find((s) => s > scale * 1.01) : STEPS.findLast((s) => s < scale * 0.99);
  return next ?? scale;
}
