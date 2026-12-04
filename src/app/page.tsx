import { EditorLoader } from "@/components/EditorLoader";
import { StatusScreen } from "@/components/StatusScreen";

export default function Page() {
  return (
    <main className="h-dvh">
      <h1 className="sr-only">Halftone Studio</h1>
      <noscript>
        <div className="fixed inset-0 z-50">
          <StatusScreen code="JavaScript" title="Halftone Studio needs JavaScript">
            <p>The editor renders your photo with WebGL in the browser. Turn JavaScript on and reload to start.</p>
          </StatusScreen>
        </div>
      </noscript>
      <EditorLoader />
    </main>
  );
}
