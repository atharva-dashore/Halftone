"use client";

import { useId } from "react";

/** 5x5 dot grid that grades from solid to fine along the diagonal: a halftone in miniature. */
export function LogoMark({ size = 20 }: { size?: number }) {
  const dots = [];
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 5; i++) {
      const t = (i + j) / 8;
      dots.push(<circle key={`${i}-${j}`} cx={2 + i * 4} cy={2 + j * 4} r={1.95 - t * 1.6} />);
    }
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="var(--color-amber)" aria-hidden="true">
      {dots}
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 select-none">
      <LogoMark />
      <span className="text-[13px] leading-none tracking-[-0.01em]">
        <span className="font-semibold text-ink">Halftone</span>{" "}
        <span className="hidden text-ink-muted sm:inline">Studio</span>
      </span>
    </span>
  );
}

/**
 * The dotted wordmark: "Halftone" set in Geist, filled with a dot screen whose dots shrink
 * from solid on the left to fine on the right.
 */
export function DottedWordmark({ height = 44 }: { height?: number }) {
  const id = useId();
  const w = 300;
  const h = 64;
  const pitch = 4.2;
  const dots = [];
  for (let y = pitch / 2; y < h; y += pitch) {
    for (let x = pitch / 2; x < w; x += pitch) {
      const t = x / w;
      const r = pitch * 0.5 * (1.08 - t * 0.78);
      dots.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={r} />);
    }
  }
  return (
    <svg
      role="img"
      aria-label="Halftone"
      viewBox={`0 0 ${w} ${h}`}
      height={height}
      width={(height * w) / h}
      className="block"
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <text
            x="0"
            y="52"
            fontFamily="var(--font-geist), sans-serif"
            fontWeight={700}
            fontSize="64"
            letterSpacing="-2.4"
          >
            Halftone
          </text>
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`} fill="var(--color-ink)">
        {dots}
      </g>
    </svg>
  );
}
