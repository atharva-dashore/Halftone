import Link from "next/link";
import { StatusScreen, primaryLinkClass } from "@/components/StatusScreen";

export const metadata = { title: "Page not found · Halftone Studio" };

export default function NotFound() {
  return (
    <StatusScreen code="404" title="This page isn't on the proof">
      <p>The address may be mistyped, or the page has moved.</p>
      <Link href="/" className={primaryLinkClass}>
        Open the studio
      </Link>
    </StatusScreen>
  );
}
