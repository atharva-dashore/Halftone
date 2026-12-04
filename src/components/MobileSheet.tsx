"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { PANELS, type PanelId } from "./panels/Panels";
import { ResetButton } from "./ResetButton";
import { useStudio } from "@/state/store";
import { useElementSize } from "@/lib/hooks";

/**
 * Controls on small screens: a bottom sheet with two snap points (tabs only, or open).
 * The grip follows the finger, and a quick flick is enough to open or close it.
 */
export function MobileSheet() {
  const [tab, setTab] = useState<PanelId>("presets");
  // Starts collapsed so the canvas, proof bar and samples stay visible; a tab tap opens it.
  const [open, setOpen] = useState(false);
  const [dragY, setDragY] = useState<number | null>(null);
  const start = useRef<{ y: number; t: number } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const bodyH = useElementSize(bodyRef).h || 320;
  const setSheetCover = useStudio((s) => s.setSheetCover);

  // Tell the canvas how much of the screen the open sheet covers, so the artwork refits above it.
  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const publish = () => setSheetCover(open && !mq.matches ? (sheetRef.current?.offsetHeight ?? 0) : 0);
    publish();
    mq.addEventListener("change", publish);
    return () => {
      mq.removeEventListener("change", publish);
      setSheetCover(0);
    };
  }, [open, bodyH, setSheetCover]);

  const { Panel } = PANELS.find((p) => p.id === tab)!;

  const onDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, t: performance.now() };
    setDragY(0);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    // Follow the finger inside the travel range; resist beyond it.
    const lo = open ? 0 : -bodyH;
    const hi = open ? bodyH : 0;
    const clamped = dy < lo ? lo + (dy - lo) * 0.2 : dy > hi ? hi + (dy - hi) * 0.2 : dy;
    setDragY(clamped);
  };
  const onUp = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    const v = dy / Math.max(1, performance.now() - start.current.t);
    if (Math.abs(dy) < 4) setOpen((o) => !o);
    else if (open && (dy > bodyH * 0.35 || v > 0.4)) setOpen(false);
    else if (!open && (dy < -bodyH * 0.35 || v < -0.4)) setOpen(true);
    start.current = null;
    setDragY(null);
  };

  const restingOffset = open ? 0 : bodyH;
  const offset = dragY === null ? restingOffset : restingOffset + dragY;

  return (
    <div className="relative z-10 shrink-0 md:hidden">
      <div
        ref={sheetRef}
        className="absolute inset-x-0 bottom-0 rounded-t-xl border-t border-hairline-strong bg-panel shadow-[0_-12px_32px_-12px_rgb(0_0_0/0.6)]"
        style={{
          transform: `translateY(${offset}px)`,
          transition: dragY === null ? "transform 380ms var(--ease-drawer)" : "none",
        }}
      >
        <div
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="flex h-6 cursor-grab touch-none items-center justify-center"
          role="button"
          tabIndex={0}
          aria-expanded={open}
          aria-label={open ? "Collapse controls" : "Expand controls"}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOpen((o) => !o)}
        >
          <span className="h-1 w-9 rounded-full bg-hairline-strong" />
        </div>
        <div role="tablist" aria-label="Controls" className="flex gap-0.5 px-3 pb-2">
          {PANELS.map((p) => (
            <button
              key={p.id}
              id={`tab-${p.id}`}
              role="tab"
              type="button"
              aria-selected={tab === p.id}
              aria-controls="sheet-panel"
              onClick={() => {
                setTab(p.id);
                setOpen(true);
              }}
              className={clsx("pressable h-11 min-w-0 flex-1 rounded-md px-1 text-xs whitespace-nowrap", tab === p.id ? "bg-raised text-ink" : "text-ink-muted")}
            >
              {p.title}
            </button>
          ))}
          <ResetButton compact />
        </div>
        <div ref={bodyRef} id="sheet-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="h-[min(42dvh,320px)] overflow-y-auto border-t border-hairline px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Panel />
        </div>
      </div>
      {/* Reserve the collapsed height so the canvas never sits under the tab row. */}
      <div className="h-[calc(5.75rem+env(safe-area-inset-bottom))]" aria-hidden="true" />
    </div>
  );
}
