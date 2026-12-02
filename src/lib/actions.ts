import { ImageLoadError, loadImageFile, loadImageUrl, type LoadedImage } from "./load-image";
import { releaseOffscreenSource } from "./offscreen";
import { useStudio } from "@/state/store";

let fileInput: HTMLInputElement | null = null;

export function registerFileInput(el: HTMLInputElement | null) {
  fileInput = el;
}

export function openFilePicker() {
  fileInput?.click();
}

async function open(load: () => Promise<LoadedImage>) {
  const { setLoading, setImage, notify, image } = useStudio.getState();
  setLoading(true);
  try {
    const next = await load();
    if (image) releaseOffscreenSource(image.bitmap);
    setImage(next);
  } catch (err) {
    setLoading(false);
    notify(err instanceof ImageLoadError ? err.message : "Something went wrong opening that image. Please try another.");
  }
}

export const openFile = (file: File) => open(() => loadImageFile(file, file.name));
export const openSample = (url: string, name: string) => open(() => loadImageUrl(url, name));

export function removeImage() {
  const { image, removeImage } = useStudio.getState();
  if (image) releaseOffscreenSource(image.bitmap);
  removeImage();
}
