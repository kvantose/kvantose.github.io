"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { RU } from "../../shared/i18n/ru";
import styles from "./ConsentAnalytics.module.css";

const CONSENT_KEY = "sudoku.analytics-consent.v1";
type Consent = "accepted" | "declined" | null;

export function ConsentAnalytics({ measurementId }: { measurementId: string }) {
  const [consent, setConsent] = useState<Consent>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(CONSENT_KEY);
        setConsent(saved === "accepted" || saved === "declined" ? saved : null);
      } catch {
        setConsent("declined");
      }
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  function choose(next: Exclude<Consent, null>): void {
    try {
      localStorage.setItem(CONSENT_KEY, next);
    } catch {
      // Отказ хранилища не должен мешать остальному приложению.
    }
    setConsent(next);
  }

  if (!loaded) return null;

  if (consent === "accepted") {
    const config = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(measurementId)},{anonymize_ip:true});`;
    return (
      <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`} strategy="afterInteractive" />
        <Script id="sudoku-analytics" strategy="afterInteractive">{config}</Script>
      </>
    );
  }

  if (consent === "declined") return null;

  return (
    <section className={styles.banner} role="region" aria-label={RU.analytics.label}>
      <strong>{RU.analytics.title}</strong>
      <p>{RU.analytics.description}</p>
      <div className={styles.actions}>
        <button className={styles.accept} type="button" onClick={() => choose("accepted")}>{RU.analytics.accept}</button>
        <button className={styles.decline} type="button" onClick={() => choose("declined")}>{RU.analytics.decline}</button>
      </div>
    </section>
  );
}
