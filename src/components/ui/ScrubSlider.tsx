"use client";

import { Slider } from "radix-ui";
import { clsx } from "clsx";
import { useId, useRef, useState } from "react";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  /** Value shown next to the label, e.g. "12.5". */
  format: (v: number) => string;
  unit?: string;
  /** Live change during a gesture. */
  onPreview: (v: number) => void;
  /** End of a gesture: records one undo step. */
  onCommit: () => void;
  disabled?: boolean;
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const snap = (v: number, step: number, min: number) => Math.round((v - min) / step) * step + min;

/**
 * A precise slider: drag the track, drag the label to scrub (Shift for fine control),
 * click the value to type, double-click to reset, arrow keys to nudge (Shift x10).
 */
export function ScrubSlider({ label, value, min, max, step, defaultValue, format, unit, onPreview, onCommit, disabled }: Props) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const scrub = useRef<{ x: number; start: number; moved: boolean } | null>(null);

  const set = (v: number) => onPreview(clamp(snap(v, step, min), min, max));
  const resetToDefault = () => {
    onPreview(defaultValue);
    onCommit();
  };

  const onLabelPointerDown = (e: React.PointerEvent<HTMLLabelElement>) => {
    if (disabled || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrub.current = { x: e.clientX, start: value, moved: false };
  };
  const onLabelPointerMove = (e: React.PointerEvent<HTMLLabelElement>) => {
    const s = scrub.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (!s.moved && Math.abs(dx) < 3) return;
    s.moved = true;
    const perPx = ((max - min) / 240) * (e.shiftKey ? 0.1 : 1);
    set(s.start + dx * perPx);
  };
  const onLabelPointerUp = () => {
    if (scrub.current?.moved) onCommit();
    scrub.current = null;
  };

  const startEditing = () => {
    if (disabled) return;
    setDraft(format(value));
    setEditing(true);
  };
  const finishEditing = (save: boolean) => {
    setEditing(false);
    if (!save) return;
    const n = Number.parseFloat(draft.replace(",", "."));
    if (Number.isFinite(n)) {
      set(n);
      onCommit();
    }
  };

  return (
    <div className={clsx("group/slider", disabled && "opacity-50")}>
      <div className="flex h-6 items-center justify-between gap-3">
        <label
          htmlFor={id}
          onPointerDown={onLabelPointerDown}
          onPointerMove={onLabelPointerMove}
          onPointerUp={onLabelPointerUp}
          onPointerCancel={onLabelPointerUp}
          onDoubleClick={resetToDefault}
          title="Drag to adjust, double-click to reset"
          className={clsx(
            "text-ink-muted transition-colors duration-150 select-none",
            !disabled && "cursor-ew-resize hover:text-ink",
          )}
        >
          {label}
        </label>
        {editing ? (
          <input
            autoFocus
            value={draft}
            inputMode="decimal"
            aria-label={`${label} value`}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={() => finishEditing(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") finishEditing(true);
              if (e.key === "Escape") finishEditing(false);
            }}
            className="h-6 w-16 rounded-sm border border-amber/60 bg-well px-1.5 text-right font-mono text-xs tabular outline-none"
          />
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={startEditing}
            aria-label={`Edit ${label} value`}
            className="h-6 rounded-sm px-1.5 text-right font-mono text-xs text-ink tabular transition-colors duration-150 hover:bg-raised"
          >
            {format(value)}
            {unit && <span className="ml-0.5 text-ink-muted">{unit}</span>}
          </button>
        )}
      </div>
      <Slider.Root
        id={id}
        min={min}
        max={max}
        step={step}
        value={[value]}
        disabled={disabled}
        onValueChange={(v) => onPreview(v[0] ?? value)}
        onValueCommit={onCommit}
        onDoubleClick={resetToDefault}
        aria-label={label}
        className="relative flex h-5 w-full touch-none items-center select-none"
      >
        <Slider.Track className="relative h-0.5 grow overflow-hidden rounded-full bg-hairline-strong">
          <Slider.Range className="absolute h-full bg-amber" />
        </Slider.Track>
        <Slider.Thumb
          className={clsx(
            "block size-3 rounded-full bg-ink shadow-[0_0_0_3px_var(--color-panel)]",
            "transition-transform duration-150 ease-out hover:scale-110 active:scale-125",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber",
          )}
        />
      </Slider.Root>
    </div>
  );
}
