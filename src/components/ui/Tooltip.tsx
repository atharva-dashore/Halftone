"use client";

import { Tooltip as T } from "radix-ui";

export function TooltipProvider({ children }: { children: React.ReactNode }) {
  // After the first tooltip, neighbours open instantly so a toolbar feels fast.
  return (
    <T.Provider delayDuration={450} skipDelayDuration={400}>
      {children}
    </T.Provider>
  );
}

export function Tooltip({
  label,
  shortcut,
  side = "bottom",
  children,
}: {
  label: string;
  shortcut?: string;
  side?: "top" | "bottom" | "left" | "right";
  children: React.ReactNode;
}) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={6}
          className="tooltip-content z-50 flex items-center gap-2 rounded-md border border-hairline-strong bg-raised px-2 py-1 text-2xs text-ink shadow-float select-none"
        >
          {label}
          {shortcut && <kbd className="font-mono text-2xs text-ink-muted">{shortcut}</kbd>}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
