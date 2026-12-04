import { HalftoneRenderer, type RenderSource } from "@/engine/renderer";
import { spacingToPx, type Settings } from "@/state/settings";

export type { RenderSource };

/**
 * A second renderer on a detached canvas, used for exports and thumbnails so the
 * on-screen canvas never flickers. Work is queued so callers never interleave sources.
 */
let instance: HalftoneRenderer | null = null;
let currentSource: TexImageSource | null = null;
let queue: Promise<unknown> = Promise.resolve();

export function withOffscreen<T>(source: RenderSource, job: (r: HalftoneRenderer) => Promise<T>): Promise<T> {
  const run = async () => {
    instance ??= new HalftoneRenderer(document.createElement("canvas"));
    if (currentSource !== source.image) {
      instance.setSource(source.image, source.width, source.height);
      currentSource = source.image;
    }
    return job(instance);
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
  source: RenderSource,
  settings: Settings,
  size: number,
  opts: { cellPx: number; referenceSpacing: number },
): Promise<string> {
  return withOffscreen(source, async (r) => {
    const longEdge = Math.max(source.width, source.height);
    const minScale = size / Math.min(source.width, source.height);
    const scale = Math.max(minScale, opts.cellPx / spacingToPx(opts.referenceSpacing, longEdge));
    const canvas = await r.renderToCanvas(settings, scale, undefined, {
      x: Math.round((source.width * scale - size) / 2),
      y: Math.round((source.height * scale - size) * 0.4),
      width: size,
      height: size,
    });
    return canvas.toDataURL("image/png");
  });
}

/** The whole artwork scaled to fit `maxSide`. */
export function renderFit(source: RenderSource, settings: Settings, maxSide: number): Promise<string> {
  return withOffscreen(source, async (r) => {
    const canvas = await r.renderToCanvas(settings, maxSide / Math.max(source.width, source.height));
    return canvas.toDataURL("image/png");
  });
}
