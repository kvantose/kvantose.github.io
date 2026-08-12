import styles from "./Sudoku.module.css";
import { RU } from "../../shared/i18n/ru";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={styles.brand} aria-label={RU.brand.accessibleName}>
      <span className={styles.brandMark} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className={styles.brandText}>
        {RU.brand.name.toUpperCase()}
        {!compact && <small>{RU.brand.tagline}</small>}
      </span>
    </div>
  );
}
