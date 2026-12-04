"use client";

import { useStudio } from "@/state/store";
import { DEFAULT_SETTINGS, settingsEqual } from "@/state/settings";
import { Button, IconButton } from "./ui/Button";
import { ResetIcon } from "./ui/icons";

const LABEL = "Reset all settings";

/** Resets every setting to its default (one undo step). `compact` is icon-only, for the phone sheet. */
export function ResetButton({ compact }: { compact?: boolean }) {
  const isDefault = useStudio((s) => settingsEqual(s.settings, DEFAULT_SETTINGS));
  const reset = useStudio((s) => s.reset);
  if (compact) {
    return (
      <IconButton label={LABEL} title={LABEL} size="touch" onClick={reset} disabled={isDefault}>
        <ResetIcon size={15} />
      </IconButton>
    );
  }
  return (
    <Button variant="ghost" size="sm" onClick={reset} disabled={isDefault} title={LABEL}>
      <ResetIcon size={14} />
      Reset all
    </Button>
  );
}
