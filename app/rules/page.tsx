import type { Metadata } from "next";
import { GuidePage } from "../../components/content/GuidePage";
import { RU } from "../../shared/i18n/ru";

const guide = RU.guides.rules;

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: "/rules" },
  openGraph: { title: guide.title, description: guide.description, url: "/rules" },
};

export default function RulesPage() {
  return <GuidePage guide={guide} />;
}
