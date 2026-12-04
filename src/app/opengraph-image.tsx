import { ImageResponse } from "next/og";
import { BRAND, logoMarkSvg } from "@/lib/brand";
import { halftoneSvg, loadFonts, sphereTone, svgDataUri } from "./_og/art";

export const alt = "Halftone Studio: a halftone print of a lit sphere on a proof card, beside the headline “Turn photos into print-ready halftones.”";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

const CARD = 400;
const WEDGE_STEPS = 11;

/** Crop marks at the four corners of a box, drawn just outside it like a press proof. */
function TrimMarks({ box, color }: { box: number; color: string }) {
  const gap = 8;
  const len = 22;
  const line = (style: React.CSSProperties) => <div style={{ position: "absolute", background: color, ...style }} />;
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: box, height: box, display: "flex" }}>
      {corners.map(([h, v]) => {
        const x = h < 0 ? 0 : box;
        const y = v < 0 ? 0 : box;
        return [
          line({ left: x, top: v < 0 ? -gap - len : box + gap, width: 1, height: len }),
          line({ top: y, left: h < 0 ? -gap - len : box + gap, height: 1, width: len }),
        ];
      })}
    </div>
  );
}

export default async function OpenGraphImage() {
  const art = halftoneSvg({
    width: CARD,
    height: CARD,
    pitch: 11,
    angle: 45,
    ink: BRAND.paperInk,
    paper: BRAND.paper,
    tone: sphereTone(CARD, CARD),
  });
  const wedge = halftoneSvg({
    width: 440,
    height: 26,
    pitch: 6.5,
    angle: 45,
    ink: BRAND.paperInk,
    paper: BRAND.paper,
    tone: (x) => Math.floor((x / 440) * WEDGE_STEPS) / (WEDGE_STEPS - 1),
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 96px 0 80px",
          background: BRAND.ground,
          fontFamily: "Geist",
          color: BRAND.ink,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <img src={svgDataUri(logoMarkSvg(34))} width={34} height={34} alt="" />
            <div style={{ display: "flex", fontSize: 28, fontWeight: 600, letterSpacing: "-0.01em" }}>
              Halftone<span style={{ color: BRAND.muted, fontWeight: 400, marginLeft: 8 }}>Studio</span>
            </div>
          </div>

          <div style={{ display: "flex", marginTop: 44, fontSize: 62, fontWeight: 600, lineHeight: 1.06, letterSpacing: "-0.035em" }}>
            Turn photos into print-ready halftones.
          </div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 25, lineHeight: 1.4, color: BRAND.muted }}>
            Live dot screens, presets and high-res export. Nothing leaves your browser.
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 52, fontFamily: "Geist Mono", fontSize: 15, color: BRAND.muted }}>
            <span>0%</span>
            <div style={{ display: "flex", padding: 1, background: "#3d3a36", borderRadius: 3 }}>
              <img src={svgDataUri(wedge)} width={440} height={26} alt="" style={{ borderRadius: 2 }} />
            </div>
            <span>100%</span>
          </div>
        </div>

        <div style={{ position: "relative", display: "flex", width: CARD, height: CARD }}>
          <img src={svgDataUri(art)} width={CARD} height={CARD} alt="" style={{ boxShadow: "0 30px 70px -20px rgba(0,0,0,0.85)" }} />
          <TrimMarks box={CARD} color="#5c5852" />
        </div>
      </div>
    ),
    { ...size, fonts: await loadFonts() },
  );
}
