import { ImageResponse } from "next/og";

import { latticeSvgDocument } from "@/components/stage/scenes/lattice-core/lattice-projection";
import { site } from "@/config/site";

export const SHARE_SIZE = { width: 1200, height: 630 };

const lattice = `data:image/svg+xml;base64,${Buffer.from(latticeSvgDocument()).toString("base64")}`;

/**
 * The share card: the Lattice Core on the right, an eyebrow and a title on the
 * left, in the site's palette. Rendered at build time by next/og (whose
 * bundled typeface is Geist, the site's own).
 */
export function shareImage({ eyebrow, title, footnote }: { eyebrow: string; title: string; footnote?: string }) {
  const titleSize = title.length > 34 ? 60 : title.length > 18 ? 76 : 104;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "radial-gradient(60% 80% at 76% 50%, #1b2029 0%, #08090c 70%)",
          color: "#dde1e8",
          padding: 72,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> */}
        <img src={lattice} width={620} height={620} alt="" style={{ position: "absolute", right: -30, top: 5 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 700, height: "100%" }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 6, textTransform: "uppercase", color: "#dde1e8" }}>
            {site.name}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", fontSize: 22, letterSpacing: 5, textTransform: "uppercase", color: "#829dff" }}>
              {eyebrow}
            </div>
            <div style={{ display: "flex", fontSize: titleSize, lineHeight: 1.02, letterSpacing: -2, color: "#f4f6fa" }}>
              {title}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#858d9c" }}>{footnote ?? "AI / ML engineer — recommendation systems, RAG & LLM agents"}</div>
        </div>
      </div>
    ),
    SHARE_SIZE,
  );
}
