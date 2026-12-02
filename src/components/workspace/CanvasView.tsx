"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { HalftoneRenderer } from "@/engine/renderer";
import { useStudio } from "@/state/store";
import { prefersReducedMotion } from "@/lib/platform";
import { CropMarks } from "./CropMarks";
import { CompareHandle } from "./CompareHandle";
import { ZoomPill } from "./ZoomPill";

/** Room around a fitted image for the crop marks. */
const PAD = 52;
/** Extra room at the bottom for the zoom pill. */
const PAD_BOTTOM = 36;
const DEVELOP_MS = 650;
const MIN_ZOOM = 0.02;
const MAX_ZOOM = 8;

export type ImageRect = { x: number; y: number; w: number; h: number; scale: number; fitScale: number };

export function CanvasView() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<HalftoneRenderer | null>(null);
  const frame = useRef(0);
  const develop = useRef(1);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [failed, setFailed] = useState<string | null>(null);

  const image = useStudio((s) => s.image);
  const imageVersion = useStudio((s) => s.imageVersion);
  const zoom = useStudio((s) => s.zoom);
  const pan = useStudio((s) => s.pan);
  const compare = useStudio((s) => s.compare);
  const split = useStudio((s) => s.split);
  const peek = useStudio((s) => s.peek);
  const sheetCover = useStudio((s) => s.sheetCover);

  // How much of this container the open mobile sheet hides.
  const coveredBottom = useMemo(() => {
    const el = containerRef.current;
    if (!sheetCover || !el) return 0;
    const below = window.innerHeight - el.getBoundingClientRect().bottom;
    return Math.max(0, Math.min(size.h * 0.7, sheetCover - below));
  }, [sheetCover, size]);

  // Where the image sits, in CSS px of the container.
  const rect = useMemo<ImageRect | null>(() => {
    if (!image || size.w === 0) return null;
    const pad = size.w < 640 ? 36 : PAD; // tighter on phones; still clears the crop marks
    const availH = size.h - coveredBottom;
    const bottomPad = coveredBottom ? 0 : PAD_BOTTOM; // the zoom pill sits under an open sheet
    const fitScale = Math.max(
      MIN_ZOOM,
      Math.min((size.w - pad * 2) / image.width, (availH - pad * 2 - bottomPad) / image.height),
    );
    const scale = zoom === "fit" ? fitScale : zoom;
    const w = image.width * scale;
    const h = image.height * scale;
    return {
      x: (size.w - w) / 2 + pan.x,
      y: (availH - bottomPad - h) / 2 + pan.y,
      w,
      h,
      scale,
      fitScale,
    };
  }, [image, size, zoom, pan, coveredBottom]);

  const rectRef = useRef(rect);
  rectRef.current = rect;
  const viewRef = useRef({ compare, split, peek });
  viewRef.current = { compare, split, peek };

  const draw = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = rendererRef.current;
      const box = rectRef.current;
      if (!r || !box) return;
      const dpr = r.canvas.width / Math.max(1, r.canvas.clientWidth || 1);
      const { compare: cmp, split: sp, peek: pk } = viewRef.current;
      const splitPx = pk ? r.canvas.width + 1 : cmp ? (box.x + sp * box.w) * dpr : -1;
      r.draw({
        settings: useStudio.getState().settings,
        view: { offsetX: box.x * dpr, offsetY: box.y * dpr, scale: box.scale * dpr },
        split: splitPx,
        develop: develop.current,
      });
    });
  }, []);

  // Create the renderer once.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const r = new HalftoneRenderer(canvas);
      r.onRestore = () => {
        const img = useStudio.getState().image;
        if (img) r.setSource(img.bitmap, img.width, img.height);
        draw();
      };
      rendererRef.current = r;
    } catch {
      setFailed("Your browser doesn't support WebGL2, which Halftone Studio needs to render. Try a recent version of Chrome, Edge, Firefox or Safari.");
    }
    return () => {
      cancelAnimationFrame(frame.current);
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [draw]);

  // Track the container size.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Upload a new image and let it develop.
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || !image) return;
    r.setSource(image.bitmap, image.width, image.height);
    if (prefersReducedMotion()) {
      develop.current = 1;
      draw();
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DEVELOP_MS);
      develop.current = 1 - Math.pow(1 - t, 3); // ease-out cubic
      draw();
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    develop.current = 0;
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      develop.current = 1;
    };
  }, [image, imageVersion, draw]);

  // Resize the drawing buffer and redraw when the layout or compare state changes.
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || size.w === 0) return;
    r.resize(size.w, size.h, Math.min(window.devicePixelRatio || 1, 2));
    draw();
  }, [size, rect, compare, split, peek, draw]);

  // Settings changes redraw directly, outside React rendering.
  useEffect(() => useStudio.subscribe((s, prev) => s.settings !== prev.settings && draw()), [draw]);

  // Share the current scale with the proof bar.
  useEffect(() => {
    if (rect) useStudio.getState().setViewScale(rect.scale);
  }, [rect]);

  // --- Pan and zoom -------------------------------------------------------------------

  const setZoomAt = useCallback(
    (nextScale: number, cx: number, cy: number) => {
      const box = rectRef.current;
      if (!box || !image) return;
      const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextScale));
      const ix = (cx - box.x) / box.scale;
      const iy = (cy - box.y) / box.scale;
      const nx = cx - ix * s;
      const ny = cy - iy * s;
      const st = useStudio.getState();
      st.setZoom(s);
      st.setPan({ x: nx - (size.w - image.width * s) / 2, y: ny - (size.h - PAD_BOTTOM - image.height * s) / 2 });
    },
    [image, size],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const box = rectRef.current;
      if (!box) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const b = el.getBoundingClientRect();
        setZoomAt(box.scale * Math.exp(-e.deltaY * 0.0025 * (e.deltaMode === 1 ? 16 : 1)), e.clientX - b.left, e.clientY - b.top);
      } else if (box.w > size.w - PAD || box.h > size.h - PAD) {
        const p = useStudio.getState().pan;
        useStudio.getState().setPan({ x: p.x - e.deltaX, y: p.y - e.deltaY });
        if (useStudio.getState().zoom === "fit") useStudio.getState().setZoom(box.scale);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setZoomAt, size]);

  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const canPan = !!rect && (rect.w > size.w - PAD || rect.h > size.h - PAD);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    const box = rectRef.current;
    if (!box) return;
    if (canPan) {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      if (zoom === "fit") useStudio.getState().setZoom(box.scale);
    } else if (compare) {
      const b = e.currentTarget.getBoundingClientRect();
      useStudio.getState().setSplit((e.clientX - b.left - box.x) / box.w);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    useStudio.getState().setPan({ x: d.panX + e.clientX - d.x, y: d.panY + e.clientY - d.y });
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  if (failed) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <p className="max-w-sm text-center text-ink-muted">{failed}</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      style={{ cursor: canPan ? (drag.current ? "grabbing" : "grab") : compare ? "ew-resize" : "default" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute shadow-[0_18px_48px_-16px_rgb(0_0_0/0.8),0_2px_8px_-2px_rgb(0_0_0/0.5)]"
          style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        />
      )}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={image ? `Halftone rendering of ${image.name}` : "Halftone canvas"}
        className="absolute inset-0 h-full w-full"
      />
      {rect && <CropMarks rect={rect} />}
      {rect && compare && <CompareHandle rect={rect} split={split} containerHeight={size.h} />}
      {peek && rect && (
        <span className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-md bg-ground/85 px-2 py-1 text-2xs text-ink">
          Original
        </span>
      )}
      {rect && (
        <ZoomPill
          scale={rect.scale}
          isFit={zoom === "fit"}
          onZoom={(s) => setZoomAt(s, size.w / 2, (size.h - PAD_BOTTOM) / 2)}
        />
      )}
    </div>
  );
}
