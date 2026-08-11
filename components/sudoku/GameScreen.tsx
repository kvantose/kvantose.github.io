import type { AppSettings, Difficulty, GameState } from "../../features/sudoku/model/sudoku.types";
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

const difficultyLabel: Record<Difficulty, string> = {
  easy: "Лёгкий",
  medium: "Средний",
  hard: "Сложный",
};

function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours
    ? `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
    : `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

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
        <button className={styles.backButton} onClick={onHome} aria-label="К выбору игры">
          <ChevronLeftIcon />
        </button>
        <Brand compact />
        <div className={styles.gameHeaderActions}>
          <button className={styles.iconButton} onClick={onSettings} aria-label="Открыть настройки">
            <SettingsIcon />
          </button>
        </div>
      </header>

      <section className={styles.gameShell} aria-label="Текущая партия">
        <div className={styles.boardColumn}>
          <div className={styles.gameMeta}>
            <div>
              <span className={styles.difficultyPill}>{difficultyLabel[game.difficulty]}</span>
              <small>№ {game.puzzleId.slice(-6).toUpperCase()}</small>
            </div>
            <button
              className={styles.timerButton}
              onClick={paused ? onResume : onPause}
              aria-label={paused ? "Продолжить игру" : "Поставить игру на паузу"}
            >
              {paused ? <PlayIcon /> : <PauseIcon />}
              <time>{formatTime(game.elapsedSeconds)}</time>
            </button>
          </div>

          <div className={styles.boardStage}>
            {paused ? (
              <div className={styles.pauseCard} role="status">
                <span><PauseIcon /></span>
                <h2>Небольшая пауза</h2>
                <p>Поле скрыто, а таймер остановлен.</p>
                <button className={styles.primaryButton} onClick={onResume} autoFocus>
                  <PlayIcon /> Продолжить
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

        <aside className={styles.controlPanel} aria-label="Панель управления">
          <div className={styles.toolRow}>
            <button onClick={onUndo} disabled={paused || game.undoStack.length === 0} aria-label="Отменить действие">
              <UndoIcon /><span>Отмена</span>
            </button>
            <button onClick={onRedo} disabled={paused || game.redoStack.length === 0} aria-label="Повторить действие">
              <RedoIcon /><span>Повтор</span>
            </button>
            <button onClick={onDelete} disabled={paused} aria-label="Очистить выбранную клетку">
              <EraseIcon /><span>Стереть</span>
            </button>
            <button
              onClick={onToggleNotes}
              disabled={paused}
              className={game.noteMode ? styles.toolActive : ""}
              aria-pressed={game.noteMode}
              aria-label="Переключить заметки, горячая клавиша N"
            >
              <NoteIcon /><span>Заметки</span><i>{game.noteMode ? "Вкл" : "N"}</i>
            </button>
            <button
              onClick={onHint}
              disabled={paused || !settings.hintsEnabled}
              aria-label={settings.hintsEnabled ? "Подсказать выбранную клетку" : "Подсказки выключены"}
            >
              <SparkleIcon /><span>Подсказка</span>
            </button>
          </div>

          <div className={styles.numberPad} aria-label="Цифровая панель">
            {Array.from({ length: 9 }, (_, index) => {
              const value = index + 1;
              const placed = game.values.filter((cell) => cell === value).length;
              return (
                <button
                  key={value}
                  onClick={() => onDigit(value)}
                  disabled={paused || placed >= 9}
                  aria-label={`Ввести ${value}, размещено ${placed} из 9`}
                >
                  <strong>{value}</strong>
                  <small>{Math.max(0, 9 - placed)}</small>
                </button>
              );
            })}
          </div>

          <p className={styles.gameTip}>
            {game.noteMode ? "Режим заметок включён: повторное нажатие уберёт цифру." : "Совет: удерживайте фокус на поле и вводите цифры с клавиатуры."}
          </p>
        </aside>
      </section>
    </main>
  );
}

