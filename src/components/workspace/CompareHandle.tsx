"use client";

import { useRef } from "react";
import { useStudio } from "@/state/store";
import type { ImageRect } from "./CanvasView";

/** The before/after wipe: an amber rule with a grip, draggable and keyboard operable. */
export function CompareHandle({ rect, split, containerHeight }: { rect: ImageRect; split: number; containerHeight: number }) {
  const setSplit = useStudio((s) => s.setSplit);
  const dragging = useRef(false);
  const x = rect.x + split * rect.w;
  const top = Math.max(0, rect.y);
  const bottom = Math.min(containerHeight, rect.y + rect.h);
  const mid = (top + bottom) / 2;

  const move = (e: React.PointerEvent) => {
    const parent = (e.currentTarget as HTMLElement).parentElement;
    if (!parent) return;
    const b = parent.getBoundingClientRect();
    setSplit((e.clientX - b.left - rect.x) / rect.w);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-px bg-amber"
        style={{ left: x, top, height: bottom - top }}
      />
      <span
        className="pointer-events-none absolute rounded-sm bg-ground/85 px-1.5 py-0.5 text-2xs text-ink"
        style={{ left: Math.max(rect.x, 0) + 10, top: top + 10 }}
      >
        Original
      </span>
      <span
        className="pointer-events-none absolute rounded-sm bg-ground/85 px-1.5 py-0.5 text-2xs text-ink"
        style={{ right: `calc(100% - ${Math.min(rect.x + rect.w, 99999)}px + 10px)`, top: top + 10 }}
      >
        Halftone
      </span>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Compare position"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(split * 100)}
        aria-valuetext={`${Math.round(split * 100)}% original`}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
        }}
        onPointerMove={(e) => dragging.current && move(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 0.1 : 0.02;
          if (e.key === "ArrowLeft") setSplit(split - step);
          else if (e.key === "ArrowRight") setSplit(split + step);
          else if (e.key === "Home") setSplit(0);
          else if (e.key === "End") setSplit(1);
          else return;
          e.preventDefault();
        }}
        className="absolute flex h-9 w-6 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-full bg-amber text-amber-ink shadow-float transition-transform duration-150 ease-out hover:scale-105 active:scale-95"
        style={{ left: x, top: mid }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
          <path d="M4.5 2.5 1 6l3.5 3.5zM7.5 2.5 11 6 7.5 9.5z" />
        </svg>
      </div>
    </>
  );
}
