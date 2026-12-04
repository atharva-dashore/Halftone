import { LogoMark } from "./Logo";

/** A full-screen message in the studio's style: used for 404, crashes and the no-JavaScript fallback. */
export function StatusScreen({ code, title, children }: { code: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-5 bg-ground px-6 text-center">
      <LogoMark size={28} />
      <div>
        <p className="font-mono text-xs text-ink-faint tabular">{code}</p>
        <h1 className="mt-2 text-[17px] font-medium tracking-[-0.01em] text-ink">{title}</h1>
      </div>
      <div className="flex max-w-[42ch] flex-col items-center gap-5 text-ink-muted">{children}</div>
    </div>
  );
}

/** A link styled as the primary button, for screens that render without the editor. */
export const primaryLinkClass =
  "pressable inline-flex h-8 items-center justify-center rounded-md bg-amber px-3 text-[13px] font-medium text-amber-ink hover:bg-amber-hover";
