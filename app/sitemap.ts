import type { MetadataRoute } from "next";

const BASE = "https://lead-automation-two-steel.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/executions", "/sheet", "/notifications"].map((p) => ({ url: `${BASE}${p || "/"}`, priority: p ? 0.7 : 1 }));
}
