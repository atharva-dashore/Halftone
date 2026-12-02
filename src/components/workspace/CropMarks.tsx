import type { ImageRect } from "./CanvasView";

const M = 30; // margin the marks occupy outside the image
const GAP = 8; // space between the image edge and a mark

/** Printer's trim marks and registration targets around the image, like a press proof. */
export function CropMarks({ rect }: { rect: ImageRect }) {
  const w = rect.w + M * 2;
  const h = rect.h + M * 2;
  const L = M; // image left/top within the overlay
  const R = M + rect.w;
  const B = M + rect.h;
  const showTargets = rect.w > 160 && rect.h > 160;

  const target = (cx: number, cy: number) => (
    <g key={`${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={4.5} />
      <path d={`M${cx - 8} ${cy}h16M${cx} ${cy - 8}v16`} />
    </g>
  );

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute overflow-visible"
      style={{ left: rect.x - M, top: rect.y - M, width: w, height: h }}
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      stroke="var(--color-mark)"
      strokeWidth={1}
      shapeRendering="crispEdges"
    >
      {/* corner trim marks */}
      <path
        d={[
          `M${L} 0V${L - GAP}M0 ${L}H${L - GAP}`,
          `M${R} 0V${L - GAP}M${w} ${L}H${R + GAP}`,
          `M${L} ${h}V${B + GAP}M0 ${B}H${L - GAP}`,
          `M${R} ${h}V${B + GAP}M${w} ${B}H${R + GAP}`,
        ].join("")}
      />
      {showTargets && (
        <g shapeRendering="geometricPrecision">
          {target(L + rect.w / 2, M / 2 - 2)}
          {target(L + rect.w / 2, h - M / 2 + 2)}
          {target(M / 2 - 2, L + rect.h / 2)}
          {target(w - M / 2 + 2, L + rect.h / 2)}
        </g>
      )}
    </svg>
  );
}
