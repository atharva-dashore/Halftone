"use client";

import { useStudio } from "@/state/store";
import { openFilePicker, removeImage } from "@/lib/actions";
import { Logo } from "./Logo";
import { Button, IconButton } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";
import { CloseIcon, CompareIcon, DownloadIcon, ImageIcon, RedoIcon, UndoIcon, UploadIcon } from "./ui/icons";
import { isMac } from "@/lib/platform";

export function Header() {
  const image = useStudio((s) => s.image);
  const canUndo = useStudio((s) => s.past.length > 0);
  const canRedo = useStudio((s) => s.future.length > 0);
  const compare = useStudio((s) => s.compare);
  const { undo, redo, setCompare, setExportOpen } = useStudio.getState();
  const mod = isMac() ? "⌘" : "Ctrl+";

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-hairline bg-panel pr-2 pl-3 sm:gap-3 sm:pl-4">
      <Logo />

      <div className="flex min-w-0 flex-1 items-center justify-center">
        {image && (
          <div className="flex min-w-0 items-center gap-0.5 rounded-md border border-hairline bg-ground p-0.5 sm:gap-1 sm:pl-2.5">
            <ImageIcon className="hidden shrink-0 text-ink-faint sm:block" />
            <span className="ml-1 hidden truncate text-xs text-ink sm:block" title={image.name}>
              {image.name}
            </span>
            <span className="ml-2 hidden shrink-0 font-mono text-2xs text-ink-muted tabular sm:inline">
              {image.width} × {image.height}
            </span>
            <Tooltip label="Replace image" shortcut={`${mod}O`}>
              <IconButton label="Replace image" onClick={openFilePicker} className="size-7 sm:ml-1">
                <UploadIcon size={14} />
              </IconButton>
            </Tooltip>
            <Tooltip label="Remove image">
              <IconButton label="Remove image" onClick={removeImage} className="size-7">
                <CloseIcon size={14} />
              </IconButton>
            </Tooltip>
          </div>
        )}
      </div>

      <div className="flex items-center gap-0.5">
        <Tooltip label="Undo" shortcut={`${mod}Z`}>
          <IconButton label="Undo" onClick={undo} disabled={!canUndo}>
            <UndoIcon />
          </IconButton>
        </Tooltip>
        <Tooltip label="Redo" shortcut={isMac() ? "⇧⌘Z" : "Ctrl+Y"}>
          <IconButton label="Redo" onClick={redo} disabled={!canRedo}>
            <RedoIcon />
          </IconButton>
        </Tooltip>
        <span className="mx-1.5 hidden h-5 w-px bg-hairline sm:block" aria-hidden="true" />
        <Tooltip label="Compare with original" shortcut="C">
          <IconButton
            label="Compare with original"
            aria-pressed={compare}
            active={compare}
            disabled={!image}
            onClick={() => setCompare(!compare)}
          >
            <CompareIcon />
          </IconButton>
        </Tooltip>
        <Tooltip label="Export artwork" shortcut={`${mod}E`}>
          <Button variant="primary" className="ml-1.5" disabled={!image} onClick={() => setExportOpen(true)}>
            <DownloadIcon size={15} />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </Tooltip>
      </div>
    </header>
  );
}
