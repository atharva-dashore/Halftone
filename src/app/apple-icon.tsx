import { ImageResponse } from "next/og";
import { BRAND, logoMarkSvg } from "@/lib/brand";
import { svgDataUri } from "./_og/art";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export const dynamic = "force-static";

/** Home-screen icon for iOS: the amber dot mark on the studio's graphite ground. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: BRAND.ground }}>
        <img src={svgDataUri(logoMarkSvg(112))} width={112} height={112} alt="" />
      </div>
    ),
    size,
  );
}
