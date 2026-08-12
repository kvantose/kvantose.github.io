import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ConsentAnalytics } from "../components/analytics/ConsentAnalytics";
import { RU } from "../shared/i18n/ru";
import "./globals.css";

const siteUrl = "https://kvantose.github.io";
const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const yandexVerification = process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION;
const analyticsId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: RU.seo.title,
    template: `%s — ${RU.brand.name}`,
  },
  description: RU.seo.description,
  applicationName: RU.brand.name,
  alternates: { canonical: "/" },
  keywords: [...RU.seo.keywords],
  icons: { icon: "/sudoku-icon.svg", apple: "/sudoku-icon.svg" },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: siteUrl,
    siteName: RU.seo.siteName,
    title: RU.seo.title,
    description: RU.seo.description,
    images: [{ url: "/sudoku-social.png", width: 1200, height: 630, alt: RU.seo.openGraphAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title: RU.seo.title,
    description: RU.seo.description,
    images: [{ url: "/sudoku-social.png", alt: RU.seo.openGraphAlt }],
  },
  verification:
    googleVerification || yandexVerification
      ? { google: googleVerification, yandex: yandexVerification }
      : undefined,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f1ea" },
    { media: "(prefers-color-scheme: dark)", color: "#151a18" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>
        {children}
        {analyticsId && /^G-[A-Z0-9]+$/.test(analyticsId) ? <ConsentAnalytics measurementId={analyticsId} /> : null}
      </body>
    </html>
  );
}
