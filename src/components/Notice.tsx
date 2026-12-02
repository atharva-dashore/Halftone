"use client";

import { useEffect } from "react";
import { clsx } from "clsx";
import { useStudio } from "@/state/store";
import { CloseIcon } from "./ui/icons";

/** A single, quiet message at the bottom of the canvas. Errors stay longer than confirmations. */
export function Notice() {
  const notice = useStudio((s) => s.notice);
  const dismiss = useStudio((s) => s.dismissNotice);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(dismiss, notice.tone === "error" ? 7000 : 3200);
    return () => clearTimeout(t);
  }, [notice, dismiss]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-16">
      {notice && (
        <div
          key={notice.id}
          role={notice.tone === "error" ? "alert" : "status"}
          className={clsx(
            "pointer-events-auto flex max-w-md items-start gap-2 rounded-lg border bg-raised py-2 pr-1.5 pl-3 text-[13px] shadow-float",
            "transition-[opacity,transform] duration-300 ease-[var(--ease-out)] starting:translate-y-2 starting:opacity-0",
            notice.tone === "error" ? "border-danger/50 text-ink" : "border-hairline-strong text-ink",
          )}
        >
          {notice.tone === "error" && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />}
          <span className="py-0.5">{notice.text}</span>
          <button type="button" onClick={dismiss} aria-label="Dismiss" className="pressable rounded-md p-1 text-ink-muted hover:bg-raised-hover hover:text-ink">
            <CloseIcon size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
