import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const pages = ["", "/how-to-play", "/rules", "/tips"];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((path, index) => ({
    url: `https://kvantose.github.io${path || "/"}`,
    lastModified: new Date("2026-08-12"),
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : 0.7,
  }));
}
