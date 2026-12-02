"use client";

import { useStudio } from "@/state/store";
import { Tooltip } from "../ui/Tooltip";
import { MinusIcon, PlusIcon } from "../ui/icons";

const STEPS = [0.05, 0.1, 0.17, 0.25, 0.33, 0.5, 0.67, 1, 1.5, 2, 3, 4, 6, 8];

export function ZoomPill({ scale, isFit, onZoom }: { scale: number; isFit: boolean; onZoom: (s: number) => void }) {
  const setZoom = useStudio((s) => s.setZoom);
  const zoomIn = () => onZoom(STEPS.find((s) => s > scale * 1.01) ?? scale);
  const zoomOut = () => onZoom([...STEPS].reverse().find((s) => s < scale * 0.99) ?? scale);
  const pct = Math.round(scale * 100);

  return (
    <div
      className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-hairline-strong bg-panel/95 p-0.5 shadow-float backdrop-blur-sm"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <Tooltip label="Zoom out" shortcut="−" side="top">
        <button type="button" aria-label="Zoom out" onClick={zoomOut} className="pressable flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-raised hover:text-ink">
          <MinusIcon size={14} />
        </button>
      </Tooltip>
      <Tooltip label={isFit ? "Actual size" : "Fit to screen"} shortcut={isFit ? "1" : "0"} side="top">
        <button
          type="button"
          onClick={() => (isFit ? onZoom(1) : setZoom("fit"))}
          className="pressable h-7 min-w-16 rounded-md px-2 font-mono text-xs text-ink tabular hover:bg-raised"
        >
          {isFit ? <span><span className="text-ink-muted">Fit</span> {pct}%</span> : `${pct}%`}
        </button>
      </Tooltip>
      <Tooltip label="Zoom in" shortcut="+" side="top">
        <button type="button" aria-label="Zoom in" onClick={zoomIn} className="pressable flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-raised hover:text-ink">
          <PlusIcon size={14} />
        </button>
      </Tooltip>
    </div>
  );
}
