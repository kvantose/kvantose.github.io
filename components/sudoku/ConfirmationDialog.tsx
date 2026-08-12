import { useEffect } from "react";
import { RU } from "../../shared/i18n/ru";
import styles from "./Sudoku.module.css";

export function ConfirmationDialog({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div className={styles.modalBackdrop} onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <section className={styles.confirmDialog} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description">
        <h2 id="confirm-title">{RU.confirmNewGame.title}</h2>
        <p id="confirm-description">{RU.confirmNewGame.description}</p>
        <div className={styles.confirmActions}>
          <button className={styles.secondaryButton} onClick={onCancel} autoFocus>{RU.confirmNewGame.cancel}</button>
          <button className={styles.dangerButton} onClick={onConfirm}>{RU.confirmNewGame.confirm}</button>
        </div>
      </section>
    </div>
  );
}

