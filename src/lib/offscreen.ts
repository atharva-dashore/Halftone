import { HalftoneRenderer } from "@/engine/renderer";
import { spacingToPx, type Settings } from "@/state/settings";

/**
 * A second renderer on a detached canvas, used for exports and thumbnails so the
 * on-screen canvas never flickers. Work is queued so callers never interleave sources.
 */
let instance: HalftoneRenderer | null = null;
let currentSource: TexImageSource | null = null;
let queue: Promise<unknown> = Promise.resolve();

function get(): HalftoneRenderer {
  if (!instance) instance = new HalftoneRenderer(document.createElement("canvas"));
  return instance;
}

export function withOffscreen<T>(
  source: { image: TexImageSource; width: number; height: number },
  job: (r: HalftoneRenderer) => Promise<T>,
): Promise<T> {
  const run = async () => {
    const r = get();
    if (currentSource !== source.image) {
      r.setSource(source.image, source.width, source.height);
      currentSource = source.image;
    }
    return job(r);
  };
  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}

/** Forget a source (e.g. a closed bitmap) so it is never sampled again. */
export function releaseOffscreenSource(image: TexImageSource) {
  if (currentSource === image) currentSource = null;
}

/**
 * A square crop from the centre of the artwork, rendered at a scale where a dot pitch of
 * `referenceSpacing` lands on `cellPx` pixels, so thumbnails show real dot character.
 */
export function renderThumbnail(
  source: { image: TexImageSource; width: number; height: number },
  settings: Settings,
  size: number,
  opts: { cellPx: number; referenceSpacing: number },
): Promise<string> {
  return withOffscreen(source, async (r) => {
    const longEdge = Math.max(source.width, source.height);
    const minScale = size / Math.min(source.width, source.height);
    const scale = Math.max(minScale, opts.cellPx / spacingToPx(opts.referenceSpacing, longEdge));
    const fullW = source.width * scale;
    const fullH = source.height * scale;
    const canvas = await r.renderToCanvas(settings, scale, undefined, {
      x: Math.round((fullW - size) / 2),
      y: Math.round((fullH - size) * 0.4),
      width: size,
      height: size,
    });
    return canvas.toDataURL("image/png");
  });
}

/** The whole artwork scaled to fit `maxSide`. */
export function renderFit(
  source: { image: TexImageSource; width: number; height: number },
  settings: Settings,
  maxSide: number,
): Promise<string> {
  return withOffscreen(source, async (r) => {
    const scale = maxSide / Math.max(source.width, source.height);
    const canvas = await r.renderToCanvas(settings, scale);
    return canvas.toDataURL("image/png");
  });
}
