"use client";

import { useEffect, useId, useRef, useState } from "react";

const HEX = /^#?[0-9a-f]{6}$/i;

/** A swatch that opens the system colour picker, plus an editable hex value. */
export function ColorField({
  label,
  value,
  onPreview,
  onCommit,
}: {
  label: string;
  value: string;
  onPreview: (hex: string) => void;
  onCommit: () => void;
}) {
  const id = useId();
  const pickerRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(value);
  }, [value, focused]);

  // React's onChange fires on every input; the native "change" event marks the end of a pick.
  useEffect(() => {
    const el = pickerRef.current;
    if (!el) return;
    const handle = () => onCommit();
    el.addEventListener("change", handle);
    return () => el.removeEventListener("change", handle);
  }, [onCommit]);

  const submit = () => {
    setFocused(false);
    if (HEX.test(draft)) {
      onPreview(`#${draft.replace("#", "").toLowerCase()}`);
      onCommit();
    } else {
      setDraft(value);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <label className="pressable relative size-8 shrink-0 cursor-pointer overflow-hidden rounded-md border border-hairline-strong hover:border-ink-faint">
        <span className="absolute inset-0.5 rounded-[3px]" style={{ background: value }} />
        <input
          ref={pickerRef}
          type="color"
          value={value}
          onChange={(e) => onPreview(e.target.value)}
          aria-label={`${label} colour picker`}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-2xs text-ink-muted">
          {label}
        </label>
        <input
          id={id}
          value={draft.toUpperCase()}
          spellCheck={false}
          maxLength={7}
          onFocus={(e) => {
            setFocused(true);
            e.currentTarget.select();
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={submit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              setDraft(value);
              e.currentTarget.blur();
            }
          }}
          className="h-5 w-full rounded-sm bg-transparent font-mono text-xs text-ink tabular outline-none focus:bg-well focus:px-1"
        />
      </div>
    </div>
  );
}
