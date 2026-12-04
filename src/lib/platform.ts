export function isMac(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

/** The platform's modifier key as shown in shortcut hints. */
export const modKey = () => (isMac() ? "⌘" : "Ctrl+");

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Device pixel ratio for canvases, capped at 2: sharper is invisible, but costs 2.25x the pixels. */
export const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

/** True when keyboard shortcuts should be ignored because the user is typing. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

type Handlers<M> = { [K in keyof M]?: (e: M[K]) => void };

/** Adds several listeners at once and returns one cleanup, ready to return from an effect. */
export function listen<T extends Window | HTMLElement>(
  target: T,
  handlers: Handlers<T extends Window ? WindowEventMap : HTMLElementEventMap>,
  options?: AddEventListenerOptions,
): () => void {
  const entries = Object.entries(handlers) as [string, EventListener][];
  for (const [type, fn] of entries) target.addEventListener(type, fn, options);
  return () => {
    for (const [type, fn] of entries) target.removeEventListener(type, fn, options);
  };
}
