"use client";

import { clsx } from "clsx";
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-amber text-amber-ink font-medium hover:bg-amber-hover disabled:bg-raised disabled:text-ink-faint",
  secondary: "bg-raised text-ink border border-hairline-strong hover:bg-raised-hover disabled:text-ink-faint",
  ghost: "text-ink-muted hover:text-ink hover:bg-raised disabled:text-ink-faint disabled:hover:bg-transparent",
};

export const Button = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" }
>(function Button({ variant = "secondary", size = "md", className, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={clsx(
        "pressable inline-flex items-center justify-center gap-1.5 rounded-md whitespace-nowrap select-none",
        size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
        variants[variant],
        className,
      )}
      {...rest}
    />
  );
});

export const IconButton = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }
>(function IconButton({ label, active, className, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={clsx(
        "pressable inline-flex items-center justify-center rounded-md select-none",
        !/\bsize-/.test(className ?? "") && "size-8",
        "disabled:text-ink-faint disabled:opacity-60",
        active
          ? "bg-amber/15 text-amber hover:bg-amber/20"
          : "text-ink-muted hover:bg-raised hover:text-ink disabled:hover:bg-transparent",
        className,
      )}
      {...rest}
    />
  );
});
