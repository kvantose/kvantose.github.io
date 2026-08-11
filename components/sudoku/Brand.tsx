import styles from "./Sudoku.module.css";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={styles.brand} aria-label="Sudoku. Тихая логика.">
      <span className={styles.brandMark} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className={styles.brandText}>
        SUDOKU
        {!compact && <small>тихая логика</small>}
      </span>
    </div>
  );
}

