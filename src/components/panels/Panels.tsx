"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { useStudio } from "@/state/store";
import { PRESETS, presetSettings } from "@/state/presets";
import {
  DEFAULT_SETTINGS,
  formatPx,
  LIMITS,
  PATTERN_LABELS,
  PATTERNS,
  pxToSpacing,
  settingsEqual,
  spacingPxRange,
  spacingToPx,
} from "@/state/settings";
import { renderThumbnail, type RenderSource } from "@/lib/offscreen";
import { pixelRatio } from "@/lib/platform";
import { referenceSphere } from "@/lib/reference";
import { ScrubSlider } from "../ui/ScrubSlider";
import { Segmented } from "../ui/Segmented";
import { SwitchRow } from "../ui/Switch";
import { ColorField } from "../ui/ColorField";
import { PatternGlyph, SwapIcon } from "../ui/icons";
import { IconButton } from "../ui/Button";
import { Tooltip } from "../ui/Tooltip";

const usePreviewCommit = () => ({
  preview: useStudio((s) => s.preview),
  commit: useStudio((s) => s.commit),
});

const useLongEdge = () => useStudio((s) => (s.image ? Math.max(s.image.width, s.image.height) : 1600));

type SliderKey = "dotSize" | "angle" | "brightness" | "contrast";

/** A slider bound to one numeric setting: its range, default and undo behaviour come from settings.ts. */
function SettingSlider({ k, label, format, unit }: { k: SliderKey; label: string; format: (v: number) => string; unit?: string }) {
  const value = useStudio((s) => s.settings[k]);
  const { preview, commit } = usePreviewCommit();
  return (
    <ScrubSlider
      label={label}
      value={value}
      {...LIMITS[k]}
      defaultValue={DEFAULT_SETTINGS[k]}
      format={format}
      unit={unit}
      onPreview={(v) => preview({ [k]: v })}
      onCommit={commit}
    />
  );
}

/** A toggle bound to one boolean setting. */
function SettingSwitch({ k, label, description }: { k: "grayscale" | "invert"; label: string; description: (on: boolean) => string }) {
  const checked = useStudio((s) => s.settings[k]);
  const apply = useStudio((s) => s.apply);
  return <SwitchRow label={label} description={description(checked)} checked={checked} onChange={(v) => apply({ [k]: v })} />;
}

const round = (v: number) => `${Math.round(v)}`;
const percent = (v: number) => `${Math.round(v * 100)}`;
const signed = (v: number) => (v > 0 ? `+${Math.round(v)}` : round(v));

/* ---------------------------------------------------------------------------------- */

/** Thumbnails of every preset on the current photo (or a reference sphere before one is open). */
function usePresetThumbnails() {
  const image = useStudio((s) => s.image);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    const sphere = image ? null : referenceSphere();
    const source: RenderSource = image
      ? { image: image.bitmap, width: image.width, height: image.height }
      : { image: sphere!, width: sphere!.width, height: sphere!.height };
    const dpr = pixelRatio();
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
          <button key={p.id} type="button" aria-pressed={active} onClick={() => applyPreset(p)} className="group pressable flex flex-col gap-1.5 text-left">
            <span
              className={clsx(
                "relative block aspect-square overflow-hidden rounded-md bg-well transition-shadow duration-150",
                active ? "ring-2 ring-amber ring-offset-2 ring-offset-panel" : "ring-1 ring-hairline group-hover:ring-ink-faint",
              )}
            >
              {thumbs[p.id] && <img src={thumbs[p.id]} alt="" className="absolute inset-0 h-full w-full" />}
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

const PATTERN_OPTIONS = PATTERNS.map((value) => ({
  value,
  label: PATTERN_LABELS[value],
  content: (
    <span className="flex flex-col items-center gap-1">
      <PatternGlyph pattern={value} size={22} />
      <span className="text-2xs leading-none">{PATTERN_LABELS[value]}</span>
    </span>
  ),
}));

export function PatternPanel() {
  const pattern = useStudio((s) => s.settings.pattern);
  const apply = useStudio((s) => s.apply);
  return <Segmented label="Dot pattern" value={pattern} onChange={(v) => apply({ pattern: v })} itemClassName="h-14" options={PATTERN_OPTIONS} />;
}

/* ---------------------------------------------------------------------------------- */

/** Spacing is stored relative to the photo's long edge but edited in the photo's own pixels. */
function SpacingSlider() {
  const spacing = useStudio((s) => s.settings.spacing);
  const { preview, commit } = usePreviewCommit();
  const longEdge = useLongEdge();
  const range = spacingPxRange(longEdge);
  return (
    <ScrubSlider
      label="Spacing"
      value={Math.min(range.max, Math.max(range.min, spacingToPx(spacing, longEdge)))}
      min={range.min}
      max={range.max}
      step={range.max - range.min > 60 ? 1 : 0.5}
      defaultValue={spacingToPx(DEFAULT_SETTINGS.spacing, longEdge)}
      format={formatPx}
      unit="px"
      onPreview={(v) => preview({ spacing: pxToSpacing(v, longEdge) })}
      onCommit={commit}
    />
  );
}

export function ScreenPanel() {
  return (
    <div className="flex flex-col gap-3">
      <SettingSlider k="dotSize" label="Dot size" format={percent} unit="%" />
      <SpacingSlider />
      <SettingSlider k="angle" label="Angle" format={round} unit="°" />
    </div>
  );
}

/* ---------------------------------------------------------------------------------- */

export function TonePanel() {
  return (
    <div className="flex flex-col gap-3">
      <SettingSlider k="brightness" label="Brightness" format={signed} />
      <SettingSlider k="contrast" label="Contrast" format={signed} />
      <div className="flex flex-col gap-1 pt-1">
        <SettingSwitch k="grayscale" label="Grayscale" description={(on) => (on ? "Dots print in the ink colour." : "Dots keep the photo's colour.")} />
        <SettingSwitch k="invert" label="Invert" description={() => "Dots grow in the highlights instead of the shadows."} />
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
          <IconButton label="Swap ink and paper" onClick={() => apply({ fg: bg, bg: fg })}>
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

/* ---------------------------------------------------------------------------------- */

/** Every control group, in order. The desktop sidebar and the phone sheet both render from this. */
export const PANELS = [
  { id: "presets", title: "Presets", Panel: PresetsPanel },
  { id: "pattern", title: "Pattern", Panel: PatternPanel },
  { id: "screen", title: "Screen", Panel: ScreenPanel },
  { id: "tone", title: "Tone", Panel: TonePanel },
  { id: "ink", title: "Ink", Panel: InkPanel },
] as const;

export type PanelId = (typeof PANELS)[number]["id"];
