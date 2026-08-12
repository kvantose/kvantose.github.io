import type { CompletedGame } from "../../features/sudoku/model/sudoku.types";
import { difficultyLabels, formatCompletedDate, formatGameTime, RU } from "../../shared/i18n/ru";
import { Brand } from "./Brand";
import { ChevronLeftIcon, HistoryIcon } from "./Icons";
import styles from "./Sudoku.module.css";

function MiniGrid({ game }: { game: CompletedGame }) {
  return (
    <span className={styles.miniGrid} aria-label={RU.history.preview} role="img">
      {game.solution.map((value, index) => (
        <i key={index} className={game.puzzle[index] ? styles.miniGiven : ""}>
          {value}
        </i>
      ))}
    </span>
  );
}

export function CompletedGameCard({
  game,
  onOpen,
}: {
  game: CompletedGame;
  onOpen: (game: CompletedGame) => void;
}) {
  const shortId = game.puzzleId.slice(-6).toUpperCase();
  return (
    <button
      type="button"
      className={styles.historyCard}
      onClick={() => onOpen(game)}
      aria-label={RU.history.openPuzzle(shortId)}
    >
      <MiniGrid game={game} />
      <span className={styles.historyCardBody}>
        <span>
          <strong>{difficultyLabels[game.difficulty]}</strong>
          <small>{formatCompletedDate(game.completedAt)} · {RU.common.puzzleNumber(shortId)}</small>
        </span>
        <span className={styles.historyStats}>
          <small>{RU.common.time} <b>{formatGameTime(game.elapsedSeconds)}</b></small>
          <small>{RU.common.mistakes} <b>{game.mistakes}</b></small>
          <small>{RU.common.hints} <b>{game.hintsUsed}</b></small>
        </span>
      </span>
      <span className={styles.historyArrow} aria-hidden="true">→</span>
    </button>
  );
}

function ReadOnlyBoard({ game }: { game: CompletedGame }) {
  return (
    <div className={`${styles.board} ${styles.readOnlyBoard}`} role="grid" aria-label={`${RU.board.label}. ${RU.history.readOnly}`}>
      {Array.from({ length: 9 }, (_, row) => (
        <div className={styles.boardRow} role="row" key={row}>
          {Array.from({ length: 9 }, (_, column) => {
            const index = row * 9 + column;
            const given = game.puzzle[index] !== 0;
            return (
              <div
                role="gridcell"
                key={index}
                className={[
                  styles.cell,
                  given ? styles.givenCell : styles.userCell,
                  column === 2 || column === 5 ? styles.blockRight : "",
                  row === 2 || row === 5 ? styles.blockBottom : "",
                ].filter(Boolean).join(" ")}
                aria-label={`${RU.board.rowColumn(row + 1, column + 1)}, ${game.solution[index]}, ${given ? RU.board.given : RU.board.user}`}
              >
                <span className={styles.cellValue}>{game.solution[index]}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function HistoryScreen({
  games,
  onBack,
  onOpen,
}: {
  games: CompletedGame[];
  onBack: () => void;
  onOpen: (game: CompletedGame) => void;
}) {
  return (
    <main className={styles.historyPage}>
      <header className={styles.gameHeader}>
        <button className={styles.backButton} onClick={onBack} aria-label={RU.common.backHome}>
          <ChevronLeftIcon />
        </button>
        <Brand compact />
        <span className={styles.headerSpacer} />
      </header>
      <section className={styles.historyShell}>
        <span className={styles.eyebrow}>{RU.history.eyebrow}</span>
        <h1>{RU.history.allTitle}</h1>
        <p>{RU.history.allDescription}</p>
        <div className={styles.historyList}>
          {games.map((game) => <CompletedGameCard key={game.puzzleId} game={game} onOpen={onOpen} />)}
        </div>
      </section>
    </main>
  );
}

export function CompletedGameScreen({
  game,
  onBack,
  onPlaySimilar,
}: {
  game: CompletedGame;
  onBack: () => void;
  onPlaySimilar: () => void;
}) {
  return (
    <main className={styles.gamePage}>
      <header className={styles.gameHeader}>
        <button className={styles.backButton} onClick={onBack} aria-label={RU.common.backList}>
          <ChevronLeftIcon />
        </button>
        <Brand compact />
        <span className={styles.headerSpacer} />
      </header>
      <section className={`${styles.gameShell} ${styles.completedGameShell}`}>
        <div className={styles.boardColumn}>
          <div className={styles.gameMeta}>
            <div>
              <span className={styles.difficultyPill}>{difficultyLabels[game.difficulty]}</span>
              <small>{RU.common.puzzleNumber(game.puzzleId.slice(-6).toUpperCase())}</small>
            </div>
            <time>{formatCompletedDate(game.completedAt)}</time>
          </div>
          <div className={styles.boardStage}><ReadOnlyBoard game={game} /></div>
        </div>
        <aside className={`${styles.controlPanel} ${styles.completedDetails}`}>
          <span className={styles.completedIcon}><HistoryIcon /></span>
          <span className={styles.eyebrow}>{RU.history.completedOn}</span>
          <h1>{formatCompletedDate(game.completedAt)}</h1>
          <p>{RU.history.readOnly}</p>
          <div className={styles.statsGrid}>
            <div><small>{RU.common.difficulty}</small><strong>{difficultyLabels[game.difficulty]}</strong></div>
            <div><small>{RU.common.time}</small><strong>{formatGameTime(game.elapsedSeconds)}</strong></div>
            <div><small>{RU.common.mistakes}</small><strong>{game.mistakes}</strong></div>
            <div><small>{RU.common.hints}</small><strong>{game.hintsUsed}</strong></div>
          </div>
          <button className={styles.primaryButton} onClick={onPlaySimilar}>{RU.history.playSimilar}</button>
        </aside>
      </section>
    </main>
  );
}
