import { useEffect } from "react";
import type { GameState } from "../../features/sudoku/model/sudoku.types";
import { TrophyIcon } from "./Icons";
import styles from "./Sudoku.module.css";

const labels = { easy: "Лёгкий", medium: "Средний", hard: "Сложный" } as const;

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function CompletionDialog({ game, onNewGame }: { game: GameState; onNewGame: () => void }) {
  useEffect(() => {
    function handleEnter(event: KeyboardEvent) {
      if (event.key === "Enter") onNewGame();
    }
    window.addEventListener("keydown", handleEnter);
    return () => window.removeEventListener("keydown", handleEnter);
  }, [onNewGame]);

  return (
    <div className={styles.modalBackdrop}>
      <section className={styles.completionDialog} role="dialog" aria-modal="true" aria-labelledby="complete-title">
        <span className={styles.trophy}><TrophyIcon /></span>
        <span className={styles.eyebrow}>СЕТКА ЗАПОЛНЕНА</span>
        <h2 id="complete-title">Великолепно!</h2>
        <p>Все цифры нашли своё место.</p>
        <div className={styles.statsGrid}>
          <div><small>Сложность</small><strong>{labels[game.difficulty]}</strong></div>
          <div><small>Время</small><strong>{formatTime(game.elapsedSeconds)}</strong></div>
          <div><small>Ошибки</small><strong>{game.mistakes}</strong></div>
          <div><small>Подсказки</small><strong>{game.hintsUsed}</strong></div>
        </div>
        <button className={styles.primaryButton} onClick={onNewGame} autoFocus>Новая игра</button>
        <small className={styles.keyboardHint}>или нажмите Enter</small>
      </section>
    </div>
  );
}

