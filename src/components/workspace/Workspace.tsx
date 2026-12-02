"use client";

import { useStudio } from "@/state/store";
import { CanvasView } from "./CanvasView";
import { EmptyState } from "./EmptyState";
import { ProofBar } from "./ProofBar";

export function Workspace() {
  const hasImage = useStudio((s) => s.image !== null);
  return (
    <section aria-label="Canvas" className="flex min-h-0 min-w-0 flex-1 flex-col bg-well">
      <div className="relative min-h-0 flex-1">{hasImage ? <CanvasView /> : <EmptyState />}</div>
      <ProofBar />
    </section>
  );
}
