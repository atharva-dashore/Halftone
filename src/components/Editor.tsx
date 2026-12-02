"use client";

import { useEffect, useRef, useState } from "react";
import { useStudio } from "@/state/store";
import { ACCEPT_ATTR } from "@/lib/load-image";
import { openFile, openFilePicker, registerFileInput } from "@/lib/actions";
import { isTyping } from "@/lib/platform";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { MobileSheet } from "./MobileSheet";
import { Workspace } from "./workspace/Workspace";
import { ExportDialog } from "./ExportDialog";
import { Notice } from "./Notice";
import { TooltipProvider } from "./ui/Tooltip";

function useShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const st = useStudio.getState();
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === "o") {
        e.preventDefault();
        openFilePicker();
        return;
      }
      if (isTyping(e.target) || st.exportOpen) return;

      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
      } else if (mod && key === "y") {
        e.preventDefault();
        st.redo();
      } else if (mod && key === "e") {
        e.preventDefault();
        if (st.image) st.setExportOpen(true);
      } else if (mod || e.altKey) {
        return;
      } else if (e.key === "\\" && st.image && !e.repeat) {
        st.setPeek(true);
      } else if (key === "c" && st.image) {
        st.setCompare(!st.compare);
      } else if ((key === "=" || key === "+" || key === "-") && st.image) {
        const steps = [0.05, 0.1, 0.17, 0.25, 0.33, 0.5, 0.67, 1, 1.5, 2, 3, 4, 6, 8];
        const s = st.viewScale;
        const next = key === "-" ? [...steps].reverse().find((v) => v < s * 0.99) : steps.find((v) => v > s * 1.01);
        if (next) st.setZoom(next);
      } else if (key === "0" && st.image) {
        st.setZoom("fit");
      } else if (key === "1" && st.image) {
        st.setZoom(1);
        st.setPan({ x: 0, y: 0 });
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "\\") useStudio.getState().setPeek(false);
    };
    const onBlur = () => useStudio.getState().setPeek(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);
}

function usePasteAndDrop() {
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  useEffect(() => {
    const hasFiles = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");
    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(e.target)) return;
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        void openFile(file);
      }
    };
    const onEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current += 1;
      setDragging(true);
    };
    const onOver = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const onLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setDragging(false);
      const file = e.dataTransfer?.files[0];
      if (file) void openFile(file);
    };
    window.addEventListener("paste", onPaste);
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragover", onOver);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  return dragging;
}

export default function Editor() {
  useShortcuts();
  const dragging = usePasteAndDrop();
  const hasImage = useStudio((s) => s.image !== null);

  return (
    <TooltipProvider>
      <div className="flex h-dvh flex-col">
        <Header />
        <div className="flex min-h-0 flex-1">
          <Workspace />
          <Sidebar />
        </div>
        <MobileSheet />
      </div>

      <input
        ref={registerFileInput}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void openFile(file);
          e.target.value = "";
        }}
      />

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-ground/80 backdrop-blur-[2px] transition-opacity duration-150 starting:opacity-0">
          <div className="relative px-16 py-12 text-center">
            <span className="absolute top-0 left-0 size-5 border-t border-l border-amber" />
            <span className="absolute top-0 right-0 size-5 border-t border-r border-amber" />
            <span className="absolute bottom-0 left-0 size-5 border-b border-l border-amber" />
            <span className="absolute right-0 bottom-0 size-5 border-r border-b border-amber" />
            <p className="text-[17px] font-medium">{hasImage ? "Drop to replace the image" : "Drop to open"}</p>
            <p className="mt-1 text-ink-muted">PNG, JPG or WebP</p>
          </div>
        </div>
      )}

      <ExportDialog />
      <Notice />
    </TooltipProvider>
  );
}
