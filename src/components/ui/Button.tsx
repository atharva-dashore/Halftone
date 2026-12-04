"use client";

import { clsx } from "clsx";

type Variant = "primary" | "secondary" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-amber text-amber-ink font-medium hover:bg-amber-hover disabled:bg-raised disabled:text-ink-faint",
  secondary: "bg-raised text-ink border border-hairline-strong hover:bg-raised-hover disabled:text-ink-faint",
  ghost: "text-ink-muted hover:text-ink hover:bg-raised disabled:text-ink-faint disabled:hover:bg-transparent",
};

type ButtonProps = React.ComponentProps<"button"> & { variant?: Variant; size?: "sm" | "md" };

export function Button({ variant = "secondary", size = "md", className, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={clsx(
        "pressable inline-flex items-center justify-center gap-1.5 rounded-md whitespace-nowrap select-none",
        size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
        VARIANTS[variant],
        className,
      )}
      {...rest}
    />
  );
}

const ICON_SIZES = { sm: "size-7", md: "size-8", touch: "size-11" } as const;

type IconButtonProps = React.ComponentProps<"button"> & { label: string; active?: boolean; size?: keyof typeof ICON_SIZES };

/** A square, icon-only button. `label` is its accessible name. */
export function IconButton({ label, active, size = "md", className, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={clsx(
        "pressable inline-flex shrink-0 items-center justify-center rounded-md select-none",
        ICON_SIZES[size],
        "disabled:text-ink-faint disabled:opacity-60",
        active
          ? "bg-amber/15 text-amber hover:bg-amber/20"
          : "text-ink-muted hover:bg-raised hover:text-ink disabled:hover:bg-transparent",
        className,
      )}
      {...rest}
    />
  );
}
