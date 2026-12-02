"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { useStudio } from "@/state/store";
import { PRESETS, presetSettings } from "@/state/presets";
import {
  DEFAULT_SETTINGS,
  formatPx,
  LIMITS,
  pxToSpacing,
  settingsEqual,
  spacingPxRange,
  spacingToPx,
  type Pattern,
  type Settings,
} from "@/state/settings";
import { renderThumbnail } from "@/lib/offscreen";
import { referenceSphere } from "@/lib/reference";
import { ScrubSlider } from "../ui/ScrubSlider";
import { Segmented } from "../ui/Segmented";
import { SwitchRow } from "../ui/Switch";
import { ColorField } from "../ui/ColorField";
import { PatternGlyph, SwapIcon } from "../ui/icons";
import { IconButton } from "../ui/Button";
import { Tooltip } from "../ui/Tooltip";

const usePreviewCommit = () => {
  const preview = useStudio((s) => s.preview);
  const commit = useStudio((s) => s.commit);
  return { preview, commit };
};

function useLongEdge() {
  return useStudio((s) => (s.image ? Math.max(s.image.width, s.image.height) : 1600));
}

/* ---------------------------------------------------------------------------------- */

function usePresetThumbnails() {
  const image = useStudio((s) => s.image);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    const source = image
      ? { image: image.bitmap, width: image.width, height: image.height }
      : (() => {
          const c = referenceSphere();
          return { image: c, width: c.width, height: c.height };
        })();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    (async () => {
      for (const p of PRESETS) {
        try {
          const url = await renderThumbnail(source, presetSettings(p), Math.round(88 * dpr), {
            cellPx: (image ? 4.5 : 5) * dpr,
            referenceSpacing: DEFAULT_SETTINGS.spacing,
          });
          if (cancelled) return;
          setThumbs((t) => ({ ...t, [p.id]: url }));
        } catch {
          /* leave the tile blank */
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [image]);

  return thumbs;
}

export function PresetsPanel() {
  const settings = useStudio((s) => s.settings);
  const applyPreset = useStudio((s) => s.applyPreset);
  const thumbs = usePresetThumbnails();

  return (
    <div className="grid grid-cols-3 gap-2">
      {PRESETS.map((p) => {
        const active = settingsEqual(settings, presetSettings(p));
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            onClick={() => applyPreset(p)}
            className="group pressable flex flex-col gap-1.5 text-left"
          >
            <span
              className={clsx(
                "relative block aspect-square overflow-hidden rounded-md bg-well transition-shadow duration-150",
                active ? "ring-2 ring-amber ring-offset-2 ring-offset-panel" : "ring-1 ring-hairline group-hover:ring-ink-faint",
              )}
            >
              {thumbs[p.id] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbs[p.id]} alt="" className="absolute inset-0 h-full w-full" />
              )}
            </span>
            <span className={clsx("truncate text-2xs transition-colors duration-150", active ? "text-ink" : "text-ink-muted group-hover:text-ink")}>
              {p.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------------------- */

const PATTERN_OPTIONS: { value: Pattern; label: string }[] = [
  { value: "circle", label: "Circle" },
  { value: "square", label: "Square" },
  { value: "diamond", label: "Diamond" },
  { value: "line", label: "Line" },
];

export function PatternPanel() {
  const pattern = useStudio((s) => s.settings.pattern);
  const apply = useStudio((s) => s.apply);
  return (
    <Segmented
      label="Dot pattern"
      value={pattern}
      onChange={(v) => apply({ pattern: v })}
      itemClassName="h-14"
      options={PATTERN_OPTIONS.map((o) => ({
        ...o,
        content: (
          <span className="flex flex-col items-center gap-1">
            <PatternGlyph pattern={o.value} size={22} />
            <span className="text-2xs leading-none">{o.label}</span>
          </span>
        ),
      }))}
    />
  );
}

/* ---------------------------------------------------------------------------------- */

export function ScreenPanel() {
  const s = useStudio((st) => st.settings);
  const { preview, commit } = usePreviewCommit();
  const longEdge = useLongEdge();
  const range = spacingPxRange(longEdge);
  const spacingPx = spacingToPx(s.spacing, longEdge);
  const pxStep = range.max - range.min > 60 ? 1 : 0.5;

  return (
    <div className="flex flex-col gap-3">
      <ScrubSlider
        label="Dot size"
        value={s.dotSize}
        {...LIMITS.dotSize}
        defaultValue={DEFAULT_SETTINGS.dotSize}
        format={(v) => `${Math.round(v * 100)}`}
        unit="%"
        onPreview={(v) => preview({ dotSize: v })}
        onCommit={commit}
      />
      <ScrubSlider
        label="Spacing"
        value={Math.min(range.max, Math.max(range.min, spacingPx))}
        min={range.min}
        max={range.max}
        step={pxStep}
        defaultValue={spacingToPx(DEFAULT_SETTINGS.spacing, longEdge)}
        format={formatPx}
        unit="px"
        onPreview={(v) => preview({ spacing: pxToSpacing(v, longEdge) })}
        onCommit={commit}
      />
      <ScrubSlider
        label="Angle"
        value={s.angle}
        {...LIMITS.angle}
        defaultValue={DEFAULT_SETTINGS.angle}
        format={(v) => `${Math.round(v)}`}
        unit="°"
        onPreview={(v) => preview({ angle: v })}
        onCommit={commit}
      />
    </div>
  );
}

/* ---------------------------------------------------------------------------------- */

const signed = (v: number) => (v > 0 ? `+${Math.round(v)}` : `${Math.round(v)}`);

export function TonePanel() {
  const s = useStudio((st) => st.settings);
  const { preview, commit } = usePreviewCommit();
  const apply = useStudio((st) => st.apply);

  return (
    <div className="flex flex-col gap-3">
      <ScrubSlider
        label="Brightness"
        value={s.brightness}
        {...LIMITS.brightness}
        defaultValue={0}
        format={signed}
        onPreview={(v) => preview({ brightness: v })}
        onCommit={commit}
      />
      <ScrubSlider
        label="Contrast"
        value={s.contrast}
        {...LIMITS.contrast}
        defaultValue={0}
        format={signed}
        onPreview={(v) => preview({ contrast: v })}
        onCommit={commit}
      />
      <div className="flex flex-col gap-1 pt-1">
        <SwitchRow
          label="Grayscale"
          description={s.grayscale ? "Dots print in the ink colour." : "Dots keep the photo's colour."}
          checked={s.grayscale}
          onChange={(v) => apply({ grayscale: v })}
        />
        <SwitchRow
          label="Invert"
          description="Dots grow in the highlights instead of the shadows."
          checked={s.invert}
          onChange={(v) => apply({ invert: v })}
        />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------------- */

const INK_PAIRS: { name: string; fg: string; bg: string }[] = [
  { name: "Newsprint", fg: "#16130f", bg: "#f3efe6" },
  { name: "Riso blue", fg: "#2b4ba5", bg: "#f2ebdd" },
  { name: "Fluorescent pink", fg: "#e2337a", bg: "#fbf3ec" },
  { name: "Safelight", fg: "#f2a23a", bg: "#16130f" },
  { name: "Blueprint", fg: "#e9eef7", bg: "#1d3f8f" },
];

export function InkPanel() {
  const fg = useStudio((s) => s.settings.fg);
  const bg = useStudio((s) => s.settings.bg);
  const grayscale = useStudio((s) => s.settings.grayscale);
  const { preview, commit } = usePreviewCommit();
  const apply = useStudio((s) => s.apply);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-2 gap-3">
          <div className={clsx(!grayscale && "opacity-50")} title={grayscale ? undefined : "Turn Grayscale on to print in a single ink"}>
            <ColorField label="Ink" value={fg} onPreview={(v) => preview({ fg: v })} onCommit={commit} />
          </div>
          <ColorField label="Paper" value={bg} onPreview={(v) => preview({ bg: v })} onCommit={commit} />
        </div>
        <Tooltip label="Swap ink and paper" side="left">
          <IconButton label="Swap ink and paper" onClick={() => apply({ fg: bg, bg: fg } satisfies Partial<Settings>)}>
            <SwapIcon />
          </IconButton>
        </Tooltip>
      </div>
      <div className="flex gap-1.5" role="group" aria-label="Ink and paper pairs">
        {INK_PAIRS.map((p) => {
          const active = p.fg === fg && p.bg === bg;
          return (
            <Tooltip key={p.name} label={p.name} side="bottom">
              <button
                type="button"
                aria-label={p.name}
                aria-pressed={active}
                onClick={() => apply({ fg: p.fg, bg: p.bg })}
                className={clsx(
                  "pressable relative h-7 flex-1 overflow-hidden rounded-md",
                  active ? "ring-2 ring-amber ring-offset-2 ring-offset-panel" : "ring-1 ring-hairline-strong hover:ring-ink-faint",
                )}
                style={{ background: p.bg }}
              >
                <span className="absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: p.fg }} />
              </button>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
