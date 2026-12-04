"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useStudio } from "@/state/store";
import { listen, pixelRatio, prefersReducedMotion } from "@/lib/platform";
import { useElementSize } from "@/lib/hooks";
import { canPan, layoutImage, visibleCenter, zoomAround, type ImageRect, type Viewport } from "./layout";
import { useRenderer } from "./useRenderer";
import { CropMarks } from "./CropMarks";
import { CompareHandle } from "./CompareHandle";
import { ZoomPill } from "./ZoomPill";

const DEVELOP_MS = 650;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

export function CanvasView() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const develop = useRef(1);
  const size = useElementSize(containerRef);

  const image = useStudio((s) => s.image);
  const imageVersion = useStudio((s) => s.imageVersion);
  const zoom = useStudio((s) => s.zoom);
  const pan = useStudio((s) => s.pan);
  const compare = useStudio((s) => s.compare);
  const split = useStudio((s) => s.split);
  const peek = useStudio((s) => s.peek);
  const sheetCover = useStudio((s) => s.sheetCover);

  // The container, minus whatever the open phone sheet hides of it.
  const view = useMemo<Viewport>(() => {
    const el = containerRef.current;
    const below = el ? window.innerHeight - el.getBoundingClientRect().bottom : 0;
    const coveredBottom = sheetCover && el ? Math.max(0, Math.min(size.h * 0.7, sheetCover - below)) : 0;
    return { w: size.w, h: size.h, coveredBottom };
  }, [sheetCover, size]);

  const rect = useMemo<ImageRect | null>(
    () => (image && view.w ? layoutImage(view, image, zoom, pan) : null),
    [image, view, zoom, pan],
  );

  // After a lost GPU context comes back, re-upload the photo and redraw.
  const { rendererRef, supported } = useRenderer(canvasRef, (r) => {
    const img = useStudio.getState().image;
    if (img) r.setSource(img.bitmap, img.width, img.height);
    draw();
  });

  // The draw callback reads the latest layout through refs, so it never needs recreating.
  const latest = useRef({ rect, compare, split, peek });
  latest.current = { rect, compare, split, peek };

  const draw = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = rendererRef.current;
      const { rect: box, compare: cmp, split: sp, peek: pk } = latest.current;
      if (!r || !box) return;
      const dpr = r.canvas.width / Math.max(1, r.canvas.clientWidth || 1);
      r.draw({
        settings: useStudio.getState().settings,
        view: { offsetX: box.x * dpr, offsetY: box.y * dpr, scale: box.scale * dpr },
        split: pk ? r.canvas.width + 1 : cmp ? (box.x + sp * box.w) * dpr : -1,
        develop: develop.current,
      });
    });
  }, [rendererRef]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Upload a new image and let it develop, like a print in the tray.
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
      develop.current = easeOutCubic(t);
      draw();
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    develop.current = 0;
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      develop.current = 1;
    };
  }, [image, imageVersion, draw, rendererRef]);

  // Resize the drawing buffer and redraw when the layout or compare state changes.
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || !size.w) return;
    r.resize(size.w, size.h, pixelRatio());
    draw();
  }, [size, rect, compare, split, peek, draw, rendererRef]);

  // Settings changes redraw directly, outside React rendering.
  useEffect(() => useStudio.subscribe((s, prev) => s.settings !== prev.settings && draw()), [draw]);

  // Share the current scale with the proof bar.
  useEffect(() => {
    if (rect) useStudio.getState().setViewScale(rect.scale);
  }, [rect]);

  // --- Pan and zoom -------------------------------------------------------------------

  const zoomAt = useCallback(
    (nextScale: number, cx: number, cy: number) => {
      const box = latest.current.rect;
      if (!box || !image) return;
      const next = zoomAround(view, image, box, nextScale, cx, cy);
      const st = useStudio.getState();
      st.setZoom(next.zoom);
      st.setPan(next.pan);
    },
    [image, view],
  );

  const pannable = !!rect && canPan(view, rect);

  // Pinch / ctrl+wheel zooms around the cursor; plain wheel pans when the image overflows.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    return listen(
      el,
      {
        wheel: (e) => {
          const box = latest.current.rect;
          if (!box) return;
          e.preventDefault();
          const st = useStudio.getState();
          if (e.ctrlKey || e.metaKey) {
            const b = el.getBoundingClientRect();
            const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
            zoomAt(box.scale * Math.exp(-delta * 0.0025), e.clientX - b.left, e.clientY - b.top);
          } else if (canPan(view, box)) {
            st.setPan({ x: st.pan.x - e.deltaX, y: st.pan.y - e.deltaY });
            if (st.zoom === "fit") st.setZoom(box.scale);
          }
        },
      },
      { passive: false },
    );
  }, [zoomAt, view]);

  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.button !== 0 && e.button !== 1) || !rect) return;
    const st = useStudio.getState();
    if (pannable) {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      if (zoom === "fit") st.setZoom(rect.scale);
    } else if (compare) {
      const b = e.currentTarget.getBoundingClientRect();
      st.setSplit((e.clientX - b.left - rect.x) / rect.w);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d) useStudio.getState().setPan({ x: d.panX + e.clientX - d.x, y: d.panY + e.clientY - d.y });
  };
  const endDrag = () => {
    drag.current = null;
  };

  if (!supported) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <p className="max-w-sm text-center text-ink-muted">
          Your browser doesn&apos;t support WebGL2, which Halftone Studio needs to render. Try a recent version of Chrome, Edge, Firefox or Safari.
        </p>
      </div>
    );
  }

  const center = visibleCenter(view);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      style={{ cursor: pannable ? (drag.current ? "grabbing" : "grab") : compare ? "ew-resize" : "default" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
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
      {rect && (
        <>
          <CropMarks rect={rect} />
          {compare && <CompareHandle rect={rect} split={split} container={view} />}
          {peek && (
            <span className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-md bg-ground/85 px-2 py-1 text-2xs text-ink">
              Original
            </span>
          )}
          <ZoomPill scale={rect.scale} isFit={zoom === "fit"} onZoom={(s) => zoomAt(s, center.x, center.y)} />
        </>
      )}
    </div>
  );
}
