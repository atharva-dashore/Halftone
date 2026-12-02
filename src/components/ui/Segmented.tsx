"use client";

import { ToggleGroup } from "radix-ui";
import { clsx } from "clsx";

export type SegmentedOption<T extends string> = { value: T; label: string; content: React.ReactNode; disabled?: boolean; hint?: string };

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  itemClassName,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegmentedOption<T>[];
  label: string;
  className?: string;
  itemClassName?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={clsx("grid gap-0.5 rounded-md border border-hairline bg-well p-0.5", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          aria-label={o.label}
          title={o.hint ?? o.label}
          disabled={o.disabled}
          className={clsx(
            "pressable flex items-center justify-center rounded-sm text-ink-muted select-none",
            "hover:text-ink disabled:text-ink-faint disabled:opacity-50 disabled:hover:text-ink-faint",
            "data-[state=on]:bg-raised data-[state=on]:text-amber data-[state=on]:shadow-[inset_0_0_0_1px_var(--color-hairline-strong)]",
            itemClassName ?? "h-8",
          )}
        >
          {o.content}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
