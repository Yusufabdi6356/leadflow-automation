import { ImageResponse } from "next/og";

export const alt = "LeadFlow: lead capture and routing pipeline";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const STEPS = ["Validate", "Dedupe", "Enrich", "Classify", "Score", "Sheet", "Slack"];
const FILLS = ["#8ec5ff", "#8ec5ff", "#9be59b", "#9be59b", "#ffe04a", "#ffffff", "#ff8a7a"];

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 72, background: "#f4efe4", color: "#111", fontFamily: "sans-serif" }}>
        <div style={{ fontSize: 36, fontWeight: 700 }}>LeadFlow</div>
        <div style={{ marginTop: 24, fontSize: 76, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>Every lead, routed in under a minute.</div>
        <div style={{ marginTop: 44, display: "flex", gap: 14 }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ display: "flex", padding: "14px 18px", border: "4px solid #111", borderRadius: 14, background: FILLS[i], boxShadow: "6px 6px 0 #111", fontSize: 24, fontWeight: 700 }}>{s}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
