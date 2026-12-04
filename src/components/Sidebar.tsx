"use client";

import { PANELS } from "./panels/Panels";
import { ResetButton } from "./ResetButton";

/** The desktop controls: every panel in one scrolling column. */
export function Sidebar() {
  return (
    <aside aria-label="Adjustments" className="hidden w-[300px] shrink-0 flex-col border-l border-hairline bg-panel md:flex lg:w-[320px]">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {PANELS.map(({ id, title, Panel }) => (
          <section key={id} aria-labelledby={`panel-${id}`} className="border-b border-hairline px-4 pt-4 pb-5 last:border-b-0">
            <h2 id={`panel-${id}`} className="mb-3 text-xs font-medium text-ink">
              {title}
            </h2>
            <Panel />
          </section>
        ))}
      </div>
      <div className="flex h-11 shrink-0 items-center justify-between border-t border-hairline px-2">
        <span className="pl-2 text-2xs text-ink-faint">Settings are saved in this browser</span>
        <ResetButton />
      </div>
    </aside>
  );
}
