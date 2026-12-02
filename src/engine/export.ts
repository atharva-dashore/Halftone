export type ExportFormat = "png" | "jpeg";

export function canvasToBlob(canvas: HTMLCanvasElement, format: ExportFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Your browser could not encode this image."))),
      format === "png" ? "image/png" : "image/jpeg",
      quality,
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** "IMG_2041.HEIC.jpg" -> "IMG_2041-halftone". Keeps names filesystem-safe. */
export function suggestFilename(sourceName: string): string {
  const stem = sourceName.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[^\w\- ]+/g, "").trim() || "artwork";
  return `${stem}-halftone`;
}

export function exportDimensions(width: number, height: number, scale: number) {
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  return { width: w, height: h, megapixels: (w * h) / 1e6 };
}
