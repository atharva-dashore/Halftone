"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HalftoneRenderer } from "@/engine/renderer";
import { useStudio } from "@/state/store";
import { formatPx, spacingToPx } from "@/state/settings";

const STEPS = 11;
const DESKTOP_W = 286;
const H = 22;
const PATTERN_NAMES = { circle: "Circle", square: "Square", diamond: "Diamond", line: "Line" } as const;

/**
 * The proof bar: a 0–100% tone wedge rendered by the real shader with the current settings,
 * so you can see how highlights and shadows will print. Dots match the canvas's scale.
 */
export function ProofBar() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<HalftoneRenderer | null>(null);
  const [width, setWidth] = useState(DESKTOP_W);
  const settings = useStudio((s) => s.settings);
  const image = useStudio((s) => s.image);
  const viewScale = useStudio((s) => s.viewScale);

  const longEdge = image ? Math.max(image.width, image.height) : 1600;
  const spacingPx = spacingToPx(settings.spacing, longEdge);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      rendererRef.current = new HalftoneRenderer(canvas);
    } catch {
      rendererRef.current = null;
    }
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, []);

  // The wedge is fixed-width on larger screens and fills the bar on phones.
  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.max(60, Math.round(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const r = rendererRef.current;
    if (!r) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    r.resize(width, H, dpr);
    // Show dots at the size they appear on the canvas, kept between 3 and 9 CSS px per cell.
    const cssCell = Math.min(9, Math.max(3, spacingPx * (image ? viewScale : 0.3)));
    const scale = (cssCell / spacingPx) * dpr;
    r.draw({ settings, view: { offsetX: 0, offsetY: 0, scale }, wedgeSteps: STEPS, wedgeReferenceLongEdge: longEdge });
  }, [settings, viewScale, image, spacingPx, longEdge, width]);

  return (
    <div className="flex h-11 shrink-0 items-center gap-5 border-t border-hairline bg-panel px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2 font-mono text-2xs text-ink-faint tabular sm:flex-none">
        <span aria-hidden="true">0%</span>
        <div className="relative min-w-0 flex-1 sm:flex-none" style={{ height: H }}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Tone wedge from 0 to 100 percent ink, rendered with the current settings"
            className="block h-full w-full rounded-[2px] ring-1 ring-hairline-strong sm:w-[286px]"
          />
          {/* step ticks: a real wedge reads as discrete patches */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex">
            {Array.from({ length: STEPS }, (_, i) => (
              <span key={i} className="flex-1 border-l border-ground/25 first:border-l-0" />
            ))}
          </div>
        </div>
        <span aria-hidden="true">100%</span>
      </div>

      <div className="hidden shrink-0 items-center gap-1 sm:flex" aria-hidden="true" title="Process colour bar">
        {["bg-cyan", "bg-magenta", "bg-yellow", "bg-[#0b0b0b] ring-1 ring-hairline-strong"].map((c) => (
          <span key={c} className={`size-2.5 rounded-[1px] ${c}`} />
        ))}
      </div>

      <dl className="ml-auto hidden shrink-0 items-center gap-4 font-mono text-2xs text-ink-muted tabular sm:flex">
        <div className="flex gap-1.5">
          <dt className="sr-only">Pattern</dt>
          <dd className="text-ink">{PATTERN_NAMES[settings.pattern]}</dd>
        </div>
        {image && (
          <div className="flex gap-1.5">
            <dt className="text-ink-faint">Pitch</dt>
            <dd>{formatPx(spacingPx)}px</dd>
          </div>
        )}
        <div className="flex gap-1.5">
          <dt className="text-ink-faint">Angle</dt>
          <dd>{settings.angle}°</dd>
        </div>
        {image && (
          <div className="hidden gap-1.5 lg:flex">
            <dt className="text-ink-faint">Screen</dt>
            <dd>{Math.round(longEdge / spacingPx)} lines</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
