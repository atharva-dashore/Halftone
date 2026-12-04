import { clampZoom, MIN_ZOOM } from "@/lib/zoom";
import type { Zoom } from "@/state/store";

/** Where the image sits in the canvas container, in CSS px; `scale` is CSS px per image px. */
export type ImageRect = { x: number; y: number; w: number; h: number; scale: number };

/** The canvas container and how much of its bottom the open phone sheet covers. */
export type Viewport = { w: number; h: number; coveredBottom: number };

type Size = { width: number; height: number };

/** Room around a fitted image for the crop marks: tighter on phones, still clear of the marks. */
const padding = (view: Viewport) => (view.w < 640 ? 36 : 52);
/** Extra room under the image for the zoom pill, unless the sheet covers that strip anyway. */
const bottomPad = (view: Viewport) => (view.coveredBottom ? 0 : 36);
/** Height of the part of the container the user can actually see. */
const visibleHeight = (view: Viewport) => view.h - view.coveredBottom - bottomPad(view);

export function fitScale(view: Viewport, image: Size): number {
  const pad = padding(view);
  return Math.max(MIN_ZOOM, Math.min((view.w - pad * 2) / image.width, (visibleHeight(view) - pad * 2) / image.height));
}

/** The centre of the visible area: where zoom buttons and shortcuts zoom around. */
export const visibleCenter = (view: Viewport) => ({ x: view.w / 2, y: visibleHeight(view) / 2 });

/** Top-left of the image when centred at `scale` with no pan. */
function centred(view: Viewport, image: Size, scale: number) {
  return { x: (view.w - image.width * scale) / 2, y: (visibleHeight(view) - image.height * scale) / 2 };
}

export function layoutImage(view: Viewport, image: Size, zoom: Zoom, pan: { x: number; y: number }): ImageRect {
  const scale = zoom === "fit" ? fitScale(view, image) : zoom;
  const origin = centred(view, image, scale);
  return { x: origin.x + pan.x, y: origin.y + pan.y, w: image.width * scale, h: image.height * scale, scale };
}

/** Zoom to `nextScale` keeping the image point under (cx, cy) still. Returns the new zoom and pan. */
export function zoomAround(view: Viewport, image: Size, rect: ImageRect, nextScale: number, cx: number, cy: number) {
  const scale = clampZoom(nextScale);
  const ix = (cx - rect.x) / rect.scale;
  const iy = (cy - rect.y) / rect.scale;
  const origin = centred(view, image, scale);
  return { zoom: scale, pan: { x: cx - ix * scale - origin.x, y: cy - iy * scale - origin.y } };
}

/** True when the image is larger than the container, so dragging pans instead of setting the compare split. */
export const canPan = (view: Viewport, rect: ImageRect) => rect.w > view.w - padding(view) || rect.h > view.h - padding(view);
