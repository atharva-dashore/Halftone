"use client";

import { Dialog } from "radix-ui";
import { useEffect, useMemo, useState } from "react";
import { useStudio } from "@/state/store";
import { withOffscreen } from "@/lib/offscreen";
import { canvasToBlob, downloadBlob, exportDimensions, suggestFilename, type ExportFormat } from "@/engine/export";
import { Segmented } from "./ui/Segmented";
import { ScrubSlider } from "./ui/ScrubSlider";
import { Button, IconButton } from "./ui/Button";
import { CloseIcon, DownloadIcon } from "./ui/icons";

const SCALES = [1, 2, 4] as const;
const MAX_MEGAPIXELS = 100;

export function ExportDialog() {
  const open = useStudio((s) => s.exportOpen);
  const setOpen = useStudio((s) => s.setExportOpen);
  const image = useStudio((s) => s.image);
  const notify = useStudio((s) => s.notify);

  const [format, setFormat] = useState<ExportFormat>("png");
  const [scale, setScale] = useState<(typeof SCALES)[number]>(2);
  const [quality, setQuality] = useState(92);
  const [name, setName] = useState("artwork-halftone");
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    if (open && image) setName(suggestFilename(image.name));
  }, [open, image]);

  const allowed = useMemo(() => {
    if (!image) return new Set<number>();
    return new Set(
      SCALES.filter((s) => {
        const d = exportDimensions(image.width, image.height, s);
        return d.megapixels <= MAX_MEGAPIXELS && Math.max(d.width, d.height) <= 32767;
      }),
    );
  }, [image]);

  // Fall back to the largest allowed size if the chosen one is too big for this image.
  useEffect(() => {
    if (allowed.size && !allowed.has(scale)) setScale(Math.max(...allowed) as (typeof SCALES)[number]);
  }, [allowed, scale]);

  if (!image) return null;
  const dims = exportDimensions(image.width, image.height, scale);
  const busy = progress !== null;

  const run = async () => {
    setProgress(0);
    try {
      const settings = useStudio.getState().settings;
      const canvas = await withOffscreen({ image: image.bitmap, width: image.width, height: image.height }, (r) =>
        r.renderToCanvas(settings, scale, (f) => setProgress(f * 0.9)),
      );
      setProgress(0.95);
      const blob = await canvasToBlob(canvas, format, quality / 100);
      canvas.width = canvas.height = 0; // free memory early
      const filename = `${name.trim() || "artwork-halftone"}.${format === "png" ? "png" : "jpg"}`;
      downloadBlob(blob, filename);
      setOpen(false);
      notify(`Saved ${filename}`, "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Export failed. Try a smaller size.");
    } finally {
      setProgress(null);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !busy && setOpen(o)}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-40 bg-black/55" />
        <Dialog.Content
          className="dialog-content fixed top-1/2 left-1/2 z-50 w-[min(420px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-hairline-strong bg-panel shadow-dialog outline-none"
          onEscapeKeyDown={(e) => busy && e.preventDefault()}
        >
          <div className="flex items-center justify-between border-b border-hairline py-2 pr-2 pl-4">
            <Dialog.Title className="text-[13px] font-medium">Export artwork</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label="Close" disabled={busy}>
                <CloseIcon />
              </IconButton>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Choose a format and size, then save the artwork to your device.</Dialog.Description>

          <div className="flex flex-col gap-5 p-4">
            <Field label="Format">
              <Segmented
                label="Format"
                value={format}
                onChange={setFormat}
                options={[
                  { value: "png", label: "PNG", content: <FormatLabel name="PNG" hint="Lossless" /> },
                  { value: "jpeg", label: "JPEG", content: <FormatLabel name="JPEG" hint="Smaller file" /> },
                ]}
                itemClassName="h-11"
              />
            </Field>

            <Field label="Size">
              <Segmented
                label="Size"
                value={String(scale)}
                onChange={(v) => setScale(Number(v) as (typeof SCALES)[number])}
                itemClassName="h-11"
                options={SCALES.map((s) => {
                  const d = exportDimensions(image.width, image.height, s);
                  const ok = allowed.has(s);
                  return {
                    value: String(s),
                    label: `${s}×`,
                    disabled: !ok,
                    hint: ok ? `${d.width} × ${d.height} px` : "Too large for a browser to export",
                    content: <FormatLabel name={`${s}×`} hint={`${d.width} × ${d.height}`} mono />,
                  };
                })}
              />
            </Field>

            {format === "jpeg" && (
              <ScrubSlider
                label="Quality"
                value={quality}
                min={50}
                max={100}
                step={1}
                defaultValue={92}
                format={(v) => `${Math.round(v)}`}
                unit="%"
                onPreview={setQuality}
                onCommit={() => {}}
              />
            )}

            <Field label="File name" htmlFor="export-name">
              <div className="flex h-8 items-center rounded-md border border-hairline-strong bg-well focus-within:border-amber/70">
                <input
                  id="export-name"
                  value={name}
                  onChange={(e) => setName(e.target.value.replace(/[\\/:*?"<>|]/g, ""))}
                  spellCheck={false}
                  className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[13px] outline-none"
                />
                <span className="pr-2.5 font-mono text-xs text-ink-faint">.{format === "png" ? "png" : "jpg"}</span>
              </div>
            </Field>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-hairline px-4 py-3">
            <p className="font-mono text-2xs text-ink-muted tabular">
              {dims.width} × {dims.height} px · {dims.megapixels.toFixed(1)} MP
            </p>
            <Button variant="primary" onClick={run} disabled={busy || !allowed.size} className="relative min-w-28 overflow-hidden">
              {busy && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-amber-hover transition-[width] duration-150 ease-out"
                  style={{ width: `${Math.round((progress ?? 0) * 100)}%` }}
                />
              )}
              <span className="relative flex items-center gap-1.5">
                <DownloadIcon size={15} />
                {busy ? `Rendering ${Math.round((progress ?? 0) * 100)}%` : "Export"}
              </span>
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-xs text-ink-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

function FormatLabel({ name, hint, mono }: { name: string; hint: string; mono?: boolean }) {
  return (
    <span className="flex flex-col items-center leading-tight">
      <span className="text-[13px] text-current">{name}</span>
      <span className={`text-2xs text-ink-faint ${mono ? "font-mono tabular" : ""}`}>{hint}</span>
    </span>
  );
}
