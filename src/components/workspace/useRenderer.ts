import { useEffect, useRef, useState, type RefObject } from "react";
import { HalftoneRenderer } from "@/engine/renderer";

/**
 * Owns a HalftoneRenderer for a canvas for the component's lifetime.
 * `supported` is false when the browser has no WebGL2.
 */
export function useRenderer(canvasRef: RefObject<HTMLCanvasElement | null>, onRestore?: (r: HalftoneRenderer) => void) {
  const rendererRef = useRef<HalftoneRenderer | null>(null);
  const [supported, setSupported] = useState(true);
  const restoreRef = useRef(onRestore);
  restoreRef.current = onRestore;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const r = new HalftoneRenderer(canvas);
      r.onRestore = () => restoreRef.current?.(r);
      rendererRef.current = r;
    } catch {
      setSupported(false);
    }
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [canvasRef]);

  return { rendererRef, supported };
}
