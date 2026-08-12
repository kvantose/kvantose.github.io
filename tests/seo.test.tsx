import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import Home from "../app/page";
import manifest from "../app/manifest";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { metadata as rootMetadata } from "../app/layout";
import HowToPlayPage, { metadata as howToPlayMetadata } from "../app/how-to-play/page";
import RulesPage, { metadata as rulesMetadata } from "../app/rules/page";
import TipsPage, { metadata as tipsMetadata } from "../app/tips/page";
import { RU } from "../shared/i18n/ru";

describe("static SEO", () => {
  test("renders meaningful homepage content and one H1 before gameplay starts", () => {
    render(<Home />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(RU.start.title);
    expect(screen.getByText(RU.seo.detailsParagraphs[0])).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Как играть в судоку/ })).toHaveAttribute("href", "/how-to-play");
    const structuredData = document.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
    expect(structuredData?.textContent).toContain("WebApplication");
    expect(structuredData?.textContent).toContain("VideoGame");
  });

  test("exposes canonical metadata, robots, sitemap and install manifest", () => {
    expect(RU.seo.title.length).toBeGreaterThanOrEqual(50);
    expect(RU.seo.title.length).toBeLessThanOrEqual(60);
    expect(RU.seo.description.length).toBeGreaterThanOrEqual(140);
    expect(RU.seo.description.length).toBeLessThanOrEqual(160);
    expect(rootMetadata.description).toBe(RU.seo.description);
    expect(rootMetadata.alternates?.canonical).toBe("/");
    expect(rootMetadata.manifest).toBe("/manifest.webmanifest");
    expect(robots().sitemap).toBe("https://kvantose.github.io/sitemap.xml");
    expect(sitemap()).toHaveLength(4);
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "https://kvantose.github.io/",
      "https://kvantose.github.io/how-to-play",
      "https://kvantose.github.io/rules",
      "https://kvantose.github.io/tips",
    ]);
    expect(manifest()).toMatchObject({ start_url: "/", display: "standalone", lang: "ru" });
  });

  test("content guides have unique metadata, canonicals and a single H1", () => {
    const pages = [
      { Page: HowToPlayPage, metadata: howToPlayMetadata, canonical: "/how-to-play" },
      { Page: RulesPage, metadata: rulesMetadata, canonical: "/rules" },
      { Page: TipsPage, metadata: tipsMetadata, canonical: "/tips" },
    ];
    const titles = new Set(pages.map(({ metadata }) => metadata.title));
    expect(titles.size).toBe(3);

    pages.forEach(({ Page, metadata, canonical }) => {
      const { unmount } = render(<Page />);
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(metadata.alternates?.canonical).toBe(canonical);
      unmount();
    });
  });
});
