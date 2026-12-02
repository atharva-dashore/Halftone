import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { DEFAULT_SETTINGS, sanitizeSettings, settingsEqual, type Settings } from "./settings";
import { presetSettings, type Preset } from "./presets";
import type { LoadedImage } from "@/lib/load-image";

const HISTORY_LIMIT = 100;

export type Zoom = "fit" | number; // number = CSS px per image px

type State = {
  image: LoadedImage | null;
  /** Increments whenever a new image is loaded; drives the develop animation. */
  imageVersion: number;
  loading: boolean;

  settings: Settings;
  past: Settings[];
  future: Settings[];
  /** Settings at the start of an in-progress gesture (slider drag), or null. */
  gestureStart: Settings | null;

  compare: boolean;
  /** Compare split as a fraction of the visible image width. */
  split: number;
  peek: boolean;
  zoom: Zoom;
  pan: { x: number; y: number };
  /** CSS px per image px of the main canvas, shared with the proof bar. */
  viewScale: number;
  /** Viewport px covered from the bottom by the open mobile sheet (0 when closed or on desktop). */
  sheetCover: number;

  exportOpen: boolean;
  notice: { id: number; tone: "error" | "info"; text: string } | null;
};

type Actions = {
  setImage: (image: LoadedImage) => void;
  removeImage: () => void;
  setLoading: (loading: boolean) => void;

  /** Live update without a history entry; call `commit()` when the gesture ends. */
  preview: (patch: Partial<Settings>) => void;
  commit: () => void;
  /** Discrete change: one history entry. */
  apply: (patch: Partial<Settings>) => void;
  applyPreset: (preset: Preset) => void;
  reset: () => void;
  undo: () => void;
  redo: () => void;

  setCompare: (on: boolean) => void;
  setSplit: (split: number) => void;
  setPeek: (on: boolean) => void;
  setZoom: (zoom: Zoom) => void;
  setPan: (pan: { x: number; y: number }) => void;
  setViewScale: (scale: number) => void;
  setSheetCover: (px: number) => void;

  setExportOpen: (open: boolean) => void;
  notify: (text: string, tone?: "error" | "info") => void;
  dismissNotice: () => void;
};

function pushHistory(past: Settings[], entry: Settings) {
  const next = [...past, entry];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

export const useStudio = create<State & Actions>()(
  persist(
    (set, get) => ({
      image: null,
      imageVersion: 0,
      loading: false,
      settings: DEFAULT_SETTINGS,
      past: [],
      future: [],
      gestureStart: null,
      compare: false,
      split: 0.5,
      peek: false,
      zoom: "fit",
      pan: { x: 0, y: 0 },
      viewScale: 0.25,
      sheetCover: 0,
      exportOpen: false,
      notice: null,

      setImage: (image) => {
        get().image?.bitmap.close();
        set((s) => ({
          image,
          imageVersion: s.imageVersion + 1,
          loading: false,
          zoom: "fit",
          pan: { x: 0, y: 0 },
          compare: false,
          split: 0.5,
        }));
      },
      removeImage: () => {
        get().image?.bitmap.close();
        set({ image: null, compare: false, peek: false, zoom: "fit", pan: { x: 0, y: 0 }, exportOpen: false });
      },
      setLoading: (loading) => set({ loading }),

      preview: (patch) =>
        set((s) => ({
          gestureStart: s.gestureStart ?? s.settings,
          settings: { ...s.settings, ...patch },
        })),
      commit: () =>
        set((s) => {
          if (!s.gestureStart) return {};
          if (settingsEqual(s.gestureStart, s.settings)) return { gestureStart: null };
          return { past: pushHistory(s.past, s.gestureStart), future: [], gestureStart: null };
        }),
      apply: (patch) => {
        get().preview(patch);
        get().commit();
      },
      applyPreset: (preset) => {
        const next = presetSettings(preset);
        set((s) =>
          settingsEqual(s.settings, next)
            ? {}
            : { past: pushHistory(s.past, s.settings), future: [], settings: next, gestureStart: null },
        );
      },
      reset: () =>
        set((s) =>
          settingsEqual(s.settings, DEFAULT_SETTINGS)
            ? {}
            : { past: pushHistory(s.past, s.settings), future: [], settings: DEFAULT_SETTINGS, gestureStart: null },
        ),
      undo: () =>
        set((s) => {
          const prev = s.past.at(-1);
          if (!prev) return {};
          return { past: s.past.slice(0, -1), future: [s.settings, ...s.future], settings: prev, gestureStart: null };
        }),
      redo: () =>
        set((s) => {
          const [next, ...rest] = s.future;
          if (!next) return {};
          return { past: pushHistory(s.past, s.settings), future: rest, settings: next, gestureStart: null };
        }),

      setCompare: (compare) => set({ compare }),
      setSplit: (split) => set({ split: Math.min(1, Math.max(0, split)) }),
      setPeek: (peek) => set({ peek }),
      setZoom: (zoom) => set(zoom === "fit" ? { zoom, pan: { x: 0, y: 0 } } : { zoom }),
      setPan: (pan) => set({ pan }),
      setViewScale: (viewScale) => set({ viewScale }),
      setSheetCover: (sheetCover) => set({ sheetCover }),

      setExportOpen: (exportOpen) => set({ exportOpen }),
      notify: (text, tone = "error") => set({ notice: { id: Date.now(), tone, text } }),
      dismissNotice: () => set({ notice: null }),
    }),
    {
      name: "halftone-studio:settings",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ settings: s.settings }),
      merge: (persisted, current) => ({
        ...current,
        settings: sanitizeSettings((persisted as { settings?: unknown } | undefined)?.settings),
      }),
    },
  ),
);
