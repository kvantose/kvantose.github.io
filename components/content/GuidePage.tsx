import Link from "next/link";
import { RU } from "../../shared/i18n/ru";
import styles from "./GuidePage.module.css";

type Guide = {
  title: string;
  intro: string;
  sections: readonly { title: string; paragraphs: readonly string[] }[];
};

export function GuidePage({ guide }: { guide: Guide }) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/">{RU.brand.name}</Link>
        <Link className={styles.back} href="/">{RU.guides.backWithArrow}</Link>
      </header>
      <article className={styles.article}>
        <h1>{guide.title}</h1>
        <p className={styles.intro}>{guide.intro}</p>
        {guide.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
      </article>
    </main>
  );
}
