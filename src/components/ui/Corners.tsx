import { clsx } from "clsx";

/** Printer's trim marks at the four corners of the parent, which must be positioned. */
export function Corners({ className, inset = "-0.625rem" }: { className?: string; inset?: string }) {
  const sides = [
    { top: inset, left: inset, edges: "border-t border-l" },
    { top: inset, right: inset, edges: "border-t border-r" },
    { bottom: inset, left: inset, edges: "border-b border-l" },
    { bottom: inset, right: inset, edges: "border-b border-r" },
  ];
  return (
    <span aria-hidden="true" className="pointer-events-none">
      {sides.map(({ edges, ...pos }) => (
        <span key={edges} className={clsx("absolute size-4", edges, className ?? "border-mark")} style={pos} />
      ))}
    </span>
  );
}
