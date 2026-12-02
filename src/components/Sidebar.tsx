"use client";

import { useStudio } from "@/state/store";
import { DEFAULT_SETTINGS, settingsEqual } from "@/state/settings";
import { InkPanel, PatternPanel, PresetsPanel, ScreenPanel, TonePanel } from "./panels/Panels";
import { Button, IconButton } from "./ui/Button";
import { ResetIcon } from "./ui/icons";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-hairline px-4 pt-4 pb-5 last:border-b-0">
      <h2 className="mb-3 text-xs font-medium text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function ResetButton({ className, compact }: { className?: string; compact?: boolean }) {
  const isDefault = useStudio((s) => settingsEqual(s.settings, DEFAULT_SETTINGS));
  const reset = useStudio((s) => s.reset);
  if (compact) {
    return (
      <IconButton label="Reset all settings" title="Reset all settings" onClick={reset} disabled={isDefault} className={className}>
        <ResetIcon size={15} />
      </IconButton>
    );
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={reset}
      disabled={isDefault}
      aria-label="Reset all settings"
      title="Reset all settings"
      className={className}
    >
      <ResetIcon size={14} />
      {!compact && "Reset all"}
    </Button>
  );
}

export function Sidebar() {
  return (
    <aside aria-label="Adjustments" className="hidden w-[300px] shrink-0 flex-col border-l border-hairline bg-panel md:flex lg:w-[320px]">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Section title="Presets">
          <PresetsPanel />
        </Section>
        <Section title="Pattern">
          <PatternPanel />
        </Section>
        <Section title="Screen">
          <ScreenPanel />
        </Section>
        <Section title="Tone">
          <TonePanel />
        </Section>
        <Section title="Ink">
          <InkPanel />
        </Section>
      </div>
      <div className="flex h-11 shrink-0 items-center justify-between border-t border-hairline px-2">
        <span className="pl-2 text-2xs text-ink-faint">Settings are saved in this browser</span>
        <ResetButton />
      </div>
    </aside>
  );
}
