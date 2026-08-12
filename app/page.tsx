import { SudokuApp } from "../components/sudoku/SudokuApp";
import { SeoDetails, SeoLead } from "../components/sudoku/SeoContent";
import { RU } from "../shared/i18n/ru";

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["WebApplication", "VideoGame"],
    name: RU.seo.siteName,
    description: RU.seo.description,
    url: "https://kvantose.github.io/",
    inLanguage: "ru",
    applicationCategory: "GameApplication",
    operatingSystem: RU.seo.operatingSystem,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "RUB" },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SudokuApp lead={<SeoLead />} seoDetails={<SeoDetails />} />
    </>
  );
}
