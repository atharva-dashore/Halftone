"use client";

import dynamic from "next/dynamic";
import { Logo } from "./Logo";

/** The static shell shown while the editor's browser-only code loads. */
function Shell() {
  return (
    <div className="flex h-dvh flex-col" aria-busy="true">
      <div className="flex h-12 shrink-0 items-center border-b border-hairline bg-panel px-4">
        <Logo />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="flex-1 bg-well" />
        <div className="hidden w-[300px] border-l border-hairline bg-panel md:block lg:w-[320px]" />
      </div>
    </div>
  );
}

// WebGL, localStorage and the File APIs only exist in the browser, so the editor never renders on the server.
export const EditorLoader = dynamic(() => import("./Editor"), { ssr: false, loading: Shell });
