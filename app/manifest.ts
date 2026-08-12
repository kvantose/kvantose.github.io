import type { MetadataRoute } from "next";
import { RU } from "../shared/i18n/ru";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: RU.seo.siteName,
    short_name: RU.brand.name,
    description: RU.seo.description,
    start_url: "/",
    display: "standalone",
    background_color: "#f3f1ea",
    theme_color: "#486f5c",
    lang: "ru",
    icons: [{ src: "/sudoku-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
