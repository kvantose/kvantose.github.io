import { isDigitBlockedInSelectedBox } from "../../features/sudoku/model/sudoku.selectors";
import type { AppSettings, GameState } from "../../features/sudoku/model/sudoku.types";
import { difficultyLabels, formatGameTime, RU } from "../../shared/i18n/ru";
import { Brand } from "./Brand";
import {
  ChevronLeftIcon,
  EraseIcon,
  NoteIcon,
  PauseIcon,
  PlayIcon,
  RedoIcon,
  SettingsIcon,
  SparkleIcon,
  UndoIcon,
} from "./Icons";
import { SudokuBoard } from "./SudokuBoard";
import styles from "./Sudoku.module.css";

type Props = {
  game: GameState;
  settings: AppSettings;
  onHome: () => void;
  onSettings: () => void;
  onSelect: (index: number) => void;
  onDigit: (value: number) => void;
  onDelete: () => void;
  onToggleNotes: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onHint: () => void;
  onPause: () => void;
  onResume: () => void;
};

export function GameScreen({
  game,
  settings,
  onHome,
  onSettings,
  onSelect,
  onDigit,
  onDelete,
  onToggleNotes,
  onUndo,
  onRedo,
  onHint,
  onPause,
  onResume,
}: Props) {
  const paused = game.status === "paused";

  function moveSelection(index: number): void {
    onSelect(index);
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(`[data-cell="${index}"]`)?.focus();
    });
  }

  return (
    <main className={styles.gamePage}>
      <header className={styles.gameHeader}>
        <button className={styles.backButton} onClick={onHome} aria-label={RU.common.backHome}>
          <ChevronLeftIcon />
        </button>
        <Brand compact />
        <div className={styles.gameHeaderActions}>
          <button className={styles.iconButton} onClick={onSettings} aria-label={RU.start.openSettings}>
            <SettingsIcon />
          </button>
        </div>
      </header>

      <section className={styles.gameShell} aria-label={RU.game.currentGame}>
        <div className={styles.boardColumn}>
          <div className={styles.gameMeta}>
            <div>
              <span className={styles.difficultyPill}>{difficultyLabels[game.difficulty]}</span>
              <small>{RU.common.puzzleNumber(game.puzzleId.slice(-6).toUpperCase())}</small>
            </div>
            <button
              className={styles.timerButton}
              onClick={paused ? onResume : onPause}
              aria-label={paused ? RU.game.resume : RU.game.pause}
            >
              {paused ? <PlayIcon /> : <PauseIcon />}
              <time>{formatGameTime(game.elapsedSeconds)}</time>
            </button>
          </div>

          <div className={styles.boardStage}>
            {paused ? (
              <div className={styles.pauseCard} role="status">
                <span><PauseIcon /></span>
                <h2>{RU.game.pauseTitle}</h2>
                <p>{RU.game.pauseDescription}</p>
                <button className={styles.primaryButton} onClick={onResume} autoFocus>
                  <PlayIcon /> {RU.common.continue}
                </button>
              </div>
            ) : (
              <SudokuBoard
                game={game}
                settings={settings}
                onSelect={onSelect}
                onMoveSelection={moveSelection}
                onDigit={onDigit}
                onDelete={onDelete}
                onToggleNotes={onToggleNotes}
                onUndo={onUndo}
                onRedo={onRedo}
              />
            )}
          </div>
        </div>

        <aside className={styles.controlPanel} aria-label={RU.game.controls}>
          <div className={styles.toolRow}>
            <button onClick={onUndo} disabled={paused || game.undoStack.length === 0} aria-label={RU.game.undo}>
              <UndoIcon /><span>{RU.game.undo}</span>
            </button>
            <button onClick={onRedo} disabled={paused || game.redoStack.length === 0} aria-label={RU.game.redo}>
              <RedoIcon /><span>{RU.game.redo}</span>
            </button>
            <button onClick={onDelete} disabled={paused} aria-label={RU.game.erase}>
              <EraseIcon /><span>{RU.game.erase}</span>
            </button>
            <button
              onClick={onToggleNotes}
              disabled={paused}
              className={game.noteMode ? styles.toolActive : ""}
              aria-pressed={game.noteMode}
              aria-label={RU.game.notesToggle}
            >
              <NoteIcon /><span>{RU.game.notes}</span><i>{game.noteMode ? RU.game.enabled : "N"}</i>
            </button>
            <button
              onClick={onHint}
              disabled={paused || !settings.hintsEnabled}
              aria-label={settings.hintsEnabled ? RU.game.showHint : RU.game.hintsDisabled}
            >
              <SparkleIcon /><span>{RU.common.hints}</span>
            </button>
          </div>

          <div className={styles.numberPad} aria-label={RU.game.numberPad}>
            {Array.from({ length: 9 }, (_, index) => {
              const value = index + 1;
              const placed = game.values.filter((cell) => cell === value).length;
              const blockedByBox = isDigitBlockedInSelectedBox(game, settings, value);
              const disabled = paused || (!game.noteMode && placed >= 9) || blockedByBox;
              return (
                <button
                  key={value}
                  onClick={() => onDigit(value)}
                  disabled={disabled}
                  aria-disabled={disabled}
                  aria-label={blockedByBox ? RU.game.numberUsedInBox(value) : RU.game.enterNumber(value, placed)}
                >
                  <strong>{value}</strong>
                  <small>{Math.max(0, 9 - placed)}</small>
                </button>
              );
            })}
          </div>

          <p className={styles.gameTip}>
            {game.noteMode ? RU.game.notesTip : settings.hideUsedInBox ? RU.game.boxFilterTip : RU.game.keyboardTip}
          </p>
        </aside>
      </section>
    </main>
  );
}
