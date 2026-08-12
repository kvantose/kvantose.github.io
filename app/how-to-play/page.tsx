import type { Metadata } from "next";
import { GuidePage } from "../../components/content/GuidePage";
import { RU } from "../../shared/i18n/ru";

const guide = RU.guides.howToPlay;

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: "/how-to-play" },
  openGraph: { title: guide.title, description: guide.description, url: "/how-to-play" },
};

export default function HowToPlayPage() {
  return <GuidePage guide={guide} />;
}
