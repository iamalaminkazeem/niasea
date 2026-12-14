import { ImageResponse } from "next/og";

export const alt = "NIASEA — Style Within Reach";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f4efe7", color: "#242321" }}>
        <div style={{ fontSize: 140, letterSpacing: 28, fontFamily: "serif" }}>NIASEA</div>
        <div style={{ fontSize: 40, marginTop: 24, color: "#6b6458", letterSpacing: 4 }}>Style Within Reach</div>
        <div style={{ fontSize: 28, marginTop: 40, color: "#6b6458" }}>niasea.com</div>
      </div>
    ),
    size,
  );
}