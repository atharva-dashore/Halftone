export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const ACCEPT_ATTR = ".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp";
const MAX_BYTES = 60 * 1024 * 1024;
const MAX_PIXELS = 100e6;

export type LoadedImage = {
  bitmap: ImageBitmap;
  name: string;
  width: number;
  height: number;
};

export class ImageLoadError extends Error {}

function typeFromName(name: string): string | null {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "png") return "image/png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  return null;
}

/** Validates and decodes an image file. EXIF orientation is applied, so phone photos load upright. */
export async function loadImageFile(file: Blob, name: string): Promise<LoadedImage> {
  const type = file.type || typeFromName(name);
  if (!type || !(ACCEPTED_TYPES as readonly string[]).includes(type)) {
    throw new ImageLoadError("That file type isn't supported. Use a PNG, JPG or WebP image.");
  }
  if (file.size > MAX_BYTES) {
    throw new ImageLoadError("That image is over 60 MB. Try a smaller or more compressed version.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image", premultiplyAlpha: "none" });
  } catch {
    throw new ImageLoadError("This image couldn't be read. The file may be damaged.");
  }

  if (bitmap.width * bitmap.height > MAX_PIXELS) {
    bitmap.close();
    throw new ImageLoadError("That image is over 100 megapixels, which is more than a browser can edit smoothly.");
  }

  return { bitmap, name, width: bitmap.width, height: bitmap.height };
}

export async function loadImageUrl(url: string, name: string): Promise<LoadedImage> {
  const res = await fetch(url);
  if (!res.ok) throw new ImageLoadError("The sample photo couldn't be loaded. Check your connection.");
  return loadImageFile(await res.blob(), name);
}
