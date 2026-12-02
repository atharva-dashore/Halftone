"use client";

import { Switch as S } from "radix-ui";
import { useId } from "react";

export function SwitchRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <label htmlFor={id} className="cursor-pointer select-none">
        <span className="block text-ink-muted">{label}</span>
        {description && <span className="mt-0.5 block text-2xs text-ink-faint">{description}</span>}
      </label>
      <S.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="pressable relative mt-0.5 h-[18px] w-8 shrink-0 rounded-full bg-hairline-strong data-[state=checked]:bg-amber"
      >
        <S.Thumb className="block size-3.5 translate-x-0.5 rounded-full bg-ink shadow-sm transition-transform duration-200 ease-[var(--ease-out)] data-[state=checked]:translate-x-4 data-[state=checked]:bg-amber-ink" />
      </S.Root>
    </div>
  );
}
