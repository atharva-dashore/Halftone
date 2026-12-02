"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { SAMPLES, type Sample } from "@/lib/samples";
import { openFilePicker, openSample } from "@/lib/actions";
import { renderFit } from "@/lib/offscreen";
import { DEFAULT_SETTINGS } from "@/state/settings";
import { useStudio } from "@/state/store";
import { isMac } from "@/lib/platform";
import { DottedWordmark } from "../Logo";
import { Button } from "../ui/Button";
import { UploadIcon } from "../ui/icons";

/** Bolder screen for the sample thumbnails so the dots read at contact-sheet size. */
const THUMB_SETTINGS = { ...DEFAULT_SETTINGS, spacing: 0.016 };

function useSampleThumbnails() {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    // Decode in parallel; the GPU renders are queued by withOffscreen.
    for (const s of SAMPLES) {
      (async () => {
        try {
          const res = await fetch(s.file);
          const bmp = await createImageBitmap(await res.blob(), { resizeWidth: 640, resizeQuality: "high" });
          const url = await renderFit({ image: bmp, width: bmp.width, height: bmp.height }, THUMB_SETTINGS, 400);
          bmp.close();
          if (!cancelled) setThumbs((t) => ({ ...t, [s.id]: url }));
        } catch {
          if (!cancelled) setThumbs((t) => ({ ...t, [s.id]: "" }));
        }
      })();
    }
    return () => {
      cancelled = true;
    };
  }, []);
  return thumbs;
}

function SampleCard({ sample, halftone }: { sample: Sample; halftone?: string }) {
  return (
    <button
      type="button"
      onClick={() => openSample(sample.file, `${sample.id}.jpg`)}
      className="group pressable text-left"
      aria-label={`Open sample: ${sample.label}`}
    >
      <span className="relative block aspect-[4/3] overflow-hidden rounded-md bg-raised ring-1 ring-hairline transition-shadow duration-150 group-hover:ring-ink-faint">
        {/* The original sits underneath and shows on hover; if the halftone failed (""), it shows outright. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sample.file}
          alt=""
          loading="lazy"
          className={clsx(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ease-out",
            halftone === "" ? "opacity-100" : "opacity-0 [@media(hover:hover)]:group-hover:opacity-100",
          )}
        />
        {halftone && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={halftone}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ease-out starting:opacity-0 [@media(hover:hover)]:group-hover:opacity-0"
          />
        )}
      </span>
      <span className="mt-2 block text-xs text-ink">{sample.label}</span>
      <span className="block text-2xs text-ink-faint">{sample.author}</span>
    </button>
  );
}

export function EmptyState() {
  const thumbs = useSampleThumbnails();
  const loading = useStudio((s) => s.loading);

  return (
    <div className="flex h-full overflow-y-auto">
      <div className="m-auto flex w-full max-w-[680px] flex-col items-center px-6 py-10">
        <DottedWordmark height={48} />
        <p className="mt-3 text-center text-ink-muted">Turn a photograph into a print-ready dot screen.</p>

        <div className="relative mt-9 w-full">
          <Corners />
          <div className="flex flex-col items-center rounded-sm bg-panel/60 px-6 py-12 text-center">
            <p className="text-[17px] font-medium tracking-[-0.01em] text-ink">Drop a photo to begin</p>
            <p className="mt-1.5 max-w-[42ch] text-ink-muted">
              Or paste one with {isMac() ? "⌘V" : "Ctrl+V"}. PNG, JPG or WebP. Everything happens on your device, so
              nothing is uploaded.
            </p>
            <Button variant="primary" className="mt-6" onClick={openFilePicker} disabled={loading}>
              <UploadIcon size={15} />
              {loading ? "Opening…" : "Choose a photo"}
            </Button>
          </div>
        </div>

        <div className="mt-10 w-full">
          <p className="mb-3 text-ink-muted">Or try one of these</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {SAMPLES.map((s) => (
              <SampleCard key={s.id} sample={s} halftone={thumbs[s.id]} />
            ))}
          </div>
          <p className="mt-4 text-2xs text-ink-faint">
            Sample photos from{" "}
            <a href="https://unsplash.com" target="_blank" rel="noreferrer" className="underline decoration-hairline-strong underline-offset-2 hover:text-ink-muted">
              Unsplash
            </a>
            . Hover to see the original.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Trim marks around the drop zone, echoing the canvas. */
function Corners() {
  const c = "absolute size-4 border-mark";
  return (
    <span aria-hidden="true" className="pointer-events-none">
      <span className={`${c} -top-2.5 -left-2.5 border-t border-l`} />
      <span className={`${c} -top-2.5 -right-2.5 border-t border-r`} />
      <span className={`${c} -bottom-2.5 -left-2.5 border-b border-l`} />
      <span className={`${c} -right-2.5 -bottom-2.5 border-r border-b`} />
    </span>
  );
}
