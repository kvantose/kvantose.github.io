import type { Metadata } from "next";
import { GuidePage } from "../../components/content/GuidePage";
import { RU } from "../../shared/i18n/ru";

const guide = RU.guides.tips;

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: "/tips" },
  openGraph: { title: guide.title, description: guide.description, url: "/tips" },
};

export default function TipsPage() {
  return <GuidePage guide={guide} />;
}
