import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 16, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const UndoIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5.5 3.5 2.5 6.5l3 3" />
    <path d="M2.5 6.5h7a4 4 0 0 1 0 8H7" />
  </Icon>
);

export const RedoIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m10.5 3.5 3 3-3 3" />
    <path d="M13.5 6.5h-7a4 4 0 0 0 0 8H9" />
  </Icon>
);

export const CompareIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
    <path d="M8 1v14" />
    <path d="M2.75 12.75 8 7.5" strokeWidth={1.2} />
    <path d="M2.75 9.25 5.5 6.5" strokeWidth={1.2} />
  </Icon>
);

export const DownloadIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 2v8.5" />
    <path d="m4.5 7.5 3.5 3.5 3.5-3.5" />
    <path d="M2.5 13.5h11" />
  </Icon>
);

export const UploadIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 11V2.5" />
    <path d="M4.5 6 8 2.5 11.5 6" />
    <path d="M2.5 13.5h11" />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </Icon>
);

export const MinusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 8h9" />
  </Icon>
);

export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 8h9M8 3.5v9" />
  </Icon>
);

export const SwapIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 2.5v11M2 11l2.5 2.5L7 11" />
    <path d="M11.5 13.5v-11M9 5l2.5-2.5L14 5" />
  </Icon>
);

export const ResetIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 3v3.5H6" />
    <path d="M2.9 6.5A5.5 5.5 0 1 1 3.5 11" />
  </Icon>
);

export const ImageIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
    <circle cx="5.75" cy="6" r="1.25" />
    <path d="m2.5 12 3.75-3.75L9 11l2-2 2.5 2.5" />
  </Icon>
);

/** Pattern glyphs show three dots of growing size, the way the pattern grades tone. */
export function PatternGlyph({ pattern, size = 20 }: { pattern: "circle" | "square" | "diamond" | "line"; size?: number }) {
  const sizes = [1.6, 2.6, 3.8];
  const xs = [4, 9.5, 16];
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      {pattern === "line"
        ? // angled strokes that thicken left to right, like the other glyphs' dots
          [0.9, 2.1, 3.6].map((t, i) => {
            const x = xs[i]!;
            return (
              <path key={i} d={`M${x - 3.2} 16.5 L${x + 3.2} 3.5`} stroke="currentColor" strokeWidth={t} strokeLinecap="round" fill="none" />
            );
          })
        : sizes.map((r, i) => {
            const x = xs[i]!;
            if (pattern === "circle") return <circle key={i} cx={x} cy={10} r={r} />;
            if (pattern === "square") return <rect key={i} x={x - r} y={10 - r} width={r * 2} height={r * 2} />;
            return <path key={i} d={`M${x} ${10 - r * 1.25} L${x + r * 1.25} 10 L${x} ${10 + r * 1.25} L${x - r * 1.25} 10Z`} />;
          })}
    </svg>
  );
}
