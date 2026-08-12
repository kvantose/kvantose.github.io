import { useEffect } from "react";
import type { GameState } from "../../features/sudoku/model/sudoku.types";
import { difficultyLabels, formatGameTime, RU } from "../../shared/i18n/ru";
import { TrophyIcon } from "./Icons";
import styles from "./Sudoku.module.css";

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
        <span className={styles.eyebrow}>{RU.completion.eyebrow}</span>
        <h2 id="complete-title">{RU.completion.title}</h2>
        <p>{RU.completion.summary(formatGameTime(game.elapsedSeconds), game.mistakes, game.hintsUsed)}</p>
        <div className={styles.statsGrid}>
          <div><small>{RU.common.difficulty}</small><strong>{difficultyLabels[game.difficulty]}</strong></div>
          <div><small>{RU.common.time}</small><strong>{formatGameTime(game.elapsedSeconds)}</strong></div>
          <div><small>{RU.common.mistakes}</small><strong>{game.mistakes}</strong></div>
          <div><small>{RU.common.hints}</small><strong>{game.hintsUsed}</strong></div>
        </div>
        <button className={styles.primaryButton} onClick={onNewGame} autoFocus>{RU.common.newGame}</button>
        <small className={styles.keyboardHint}>{RU.completion.enterHint}</small>
      </section>
    </div>
  );
}
