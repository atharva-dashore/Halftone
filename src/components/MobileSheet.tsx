"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { InkPanel, PatternPanel, PresetsPanel, ScreenPanel, TonePanel } from "./panels/Panels";
import { ResetButton } from "./Sidebar";
import { useStudio } from "@/state/store";

const TABS = [
  { id: "presets", label: "Presets", panel: PresetsPanel },
  { id: "pattern", label: "Pattern", panel: PatternPanel },
  { id: "screen", label: "Screen", panel: ScreenPanel },
  { id: "tone", label: "Tone", panel: TonePanel },
  { id: "ink", label: "Ink", panel: InkPanel },
] as const;

type TabId = (typeof TABS)[number]["id"];

/**
 * Controls on small screens: a bottom sheet with two snap points (tabs only, or open).
 * The grip follows the finger, and a quick flick is enough to open or close it.
 */
export function MobileSheet() {
  const [tab, setTab] = useState<TabId>("presets");
  // Starts collapsed so the canvas, proof bar and samples stay visible; a tab tap opens it.
  const [open, setOpen] = useState(false);
  const [dragY, setDragY] = useState<number | null>(null);
  const [bodyH, setBodyH] = useState(320);
  const start = useRef<{ y: number; t: number } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const sheetRef = useRef<HTMLDivElement>(null);
  const setSheetCover = useStudio((s) => s.setSheetCover);

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBodyH(el.offsetHeight));
    ro.observe(el);
    setBodyH(el.offsetHeight);
    return () => ro.disconnect();
  }, []);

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

  const Panel = TABS.find((t) => t.id === tab)!.panel;

  const onDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, t: performance.now() };
    setDragY(0);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    const h = bodyRef.current?.offsetHeight ?? 240;
    // Follow the finger inside the travel range; resist beyond it.
    const lo = open ? 0 : -h;
    const hi = open ? h : 0;
    const clamped = dy < lo ? lo + (dy - lo) * 0.2 : dy > hi ? hi + (dy - hi) * 0.2 : dy;
    setDragY(clamped);
  };
  const onUp = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    const v = dy / Math.max(1, performance.now() - start.current.t);
    const h = bodyRef.current?.offsetHeight ?? 240;
    if (Math.abs(dy) < 4) setOpen((o) => !o);
    else if (open && (dy > h * 0.35 || v > 0.4)) setOpen(false);
    else if (!open && (dy < -h * 0.35 || v < -0.4)) setOpen(true);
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
        <div role="tablist" aria-label="Controls" className="flex gap-1 overflow-x-auto px-3 pb-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setOpen(true);
              }}
              className={clsx(
                "pressable h-11 shrink-0 rounded-md px-3 text-xs",
                tab === t.id ? "bg-raised text-ink" : "text-ink-muted",
              )}
            >
              {t.label}
            </button>
          ))}
          <ResetButton compact className="ml-auto size-11 shrink-0" />
        </div>
        <div ref={bodyRef} role="tabpanel" className="h-[min(42dvh,320px)] overflow-y-auto border-t border-hairline px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Panel />
        </div>
      </div>
      {/* Reserve the collapsed height so the canvas never sits under the tab row. */}
      <div className="h-[calc(5.75rem+env(safe-area-inset-bottom))]" aria-hidden="true" />
    </div>
  );
}
