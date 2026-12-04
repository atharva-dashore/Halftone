import { DEFAULT_SETTINGS, type Settings } from "./settings";

export type Preset = { id: string; name: string; settings: Partial<Settings> };

/**
 * Presets are partial settings laid over the defaults, so each one fully defines a look
 * and applying it is deterministic regardless of what the user had before.
 */
export const PRESETS: readonly Preset[] = [
  { id: "classic", name: "Classic", settings: {} },
  {
    id: "high-contrast",
    name: "High contrast",
    settings: { contrast: 55, brightness: 6, fg: "#000000", bg: "#ffffff" },
  },
  { id: "fine", name: "Fine dots", settings: { spacing: 0.0045, dotSize: 1 } },
  { id: "bold", name: "Bold dots", settings: { spacing: 0.018, dotSize: 1.1, contrast: 12 } },
  { id: "inverted", name: "Inverted", settings: { invert: true, fg: "#f3efe6", bg: "#16130f" } },
  {
    id: "mono-color",
    name: "Mono color",
    settings: { fg: "#2b4ba5", bg: "#f2ebdd", angle: 15, contrast: 10 },
  },
];

// Settings are treated as immutable, so each preset's full look is built once and shared.
const LOOKS = new Map(PRESETS.map((p) => [p.id, { ...DEFAULT_SETTINGS, ...p.settings }]));

export function presetSettings(preset: Preset): Settings {
  return LOOKS.get(preset.id) ?? { ...DEFAULT_SETTINGS, ...preset.settings };
}
