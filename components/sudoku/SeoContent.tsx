import Link from "next/link";
import { RU } from "../../shared/i18n/ru";
import styles from "./Sudoku.module.css";

export function SeoLead() {
  return (
    <>
      <span className={styles.eyebrow}>{RU.start.eyebrow}</span>
      <h1 id="welcome-title">{RU.start.title}</h1>
      <p>{RU.start.intro}</p>
    </>
  );
}

export function SeoDetails() {
  return (
    <section className={styles.seoContent} aria-labelledby="about-sudoku-title">
      <h2 id="about-sudoku-title">{RU.seo.detailsTitle}</h2>
      {RU.seo.detailsParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      <h2>{RU.seo.guidesTitle}</h2>
      <div className={styles.guideLinks}>
        {RU.seo.guides.map((guide) => (
          <Link href={guide.href} key={guide.href}>
            <strong>{guide.title}</strong>
            <span>{guide.description}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

