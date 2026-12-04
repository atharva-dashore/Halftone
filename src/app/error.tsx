"use client";

import { useEffect } from "react";
import { StatusScreen } from "@/components/StatusScreen";
import { Button } from "@/components/ui/Button";

/** Catches anything the editor throws, so a crash shows a way back instead of a blank page. */
export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <StatusScreen code="Error" title="Something went wrong">
      <p>The studio hit an unexpected problem. Your settings are saved, so reloading picks up where you left off.</p>
      <div className="flex gap-2">
        <Button variant="primary" onClick={retry}>
          Try again
        </Button>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </div>
    </StatusScreen>
  );
}
