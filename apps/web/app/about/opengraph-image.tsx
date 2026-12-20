import { ImageResponse } from "next/og";
import { TAGLINE } from "@/lib/about-owner-text";

export const alt = "About INNOVASCI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function AboutOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #102a72 0%, #035df7 62%, #03c9ca 100%)",
          padding: "72px",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ width: "56px", height: "4px", background: "#03c9ca" }} />
          <div style={{ fontSize: "26px", letterSpacing: "8px", textTransform: "uppercase" }}>INNOVASCI</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div style={{ fontSize: "64px", lineHeight: 1.1, maxWidth: "960px" }}>{TAGLINE}</div>
          <div style={{ fontSize: "28px", color: "rgba(255,255,255,0.82)" }}>About InnovaSci</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
