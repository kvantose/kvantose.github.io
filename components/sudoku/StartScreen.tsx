import type { AppSettings, Difficulty, GameState } from "../../features/sudoku/model/sudoku.types";
import { Brand } from "./Brand";
import { SettingsIcon, SparkleIcon } from "./Icons";
import styles from "./Sudoku.module.css";

const DIFFICULTIES: Array<{
  value: Difficulty;
  label: string;
  description: string;
  bars: number;
}> = [
  { value: "easy", label: "Лёгкий", description: "36–45 открытых клеток", bars: 1 },
  { value: "medium", label: "Средний", description: "30–35 открытых клеток", bars: 2 },
  { value: "hard", label: "Сложный", description: "24–29 открытых клеток", bars: 3 },
];

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

const difficultyLabel: Record<Difficulty, string> = {
  easy: "Лёгкий",
  medium: "Средний",
  hard: "Сложный",
};

type Props = {
  savedGame: GameState | null;
  settings: AppSettings;
  isGenerating: boolean;
  error: string | null;
  storageWarning: string | null;
  onStart: (difficulty: Difficulty) => void;
  onContinue: () => void;
  onSettings: () => void;
  onToggleHints: () => void;
};

export function StartScreen({
  savedGame,
  settings,
  isGenerating,
  error,
  storageWarning,
  onStart,
  onContinue,
  onSettings,
  onToggleHints,
}: Props) {
  const canContinue = savedGame && savedGame.status !== "completed";

  return (
    <main className={styles.startPage}>
      <div className={styles.ambientOne} aria-hidden="true" />
      <div className={styles.ambientTwo} aria-hidden="true" />
      <header className={styles.startHeader}>
        <Brand />
        <button className={styles.iconButton} onClick={onSettings} aria-label="Открыть настройки">
          <SettingsIcon />
        </button>
      </header>

      <section className={styles.welcomeCard} aria-labelledby="welcome-title">
        <span className={styles.eyebrow}>ТРЕНИРОВКА ВНИМАНИЯ</span>
        <h1 id="welcome-title">
          Одна сетка.
          <br />
          <em>Чистая логика.</em>
        </h1>
        <p>
          Выберите темп и устройтесь поудобнее. Каждая головоломка создаётся прямо на вашем
          устройстве.
        </p>

        {storageWarning && <div className={styles.warningBanner}>{storageWarning}</div>}

        {canContinue && (
          <button className={styles.continueCard} onClick={onContinue}>
            <span className={styles.continueIcon} aria-hidden="true">▶</span>
            <span>
              <small>НЕЗАВЕРШЁННАЯ ИГРА</small>
              <strong>Продолжить · {difficultyLabel[savedGame.difficulty]}</strong>
            </span>
            <time>{formatTime(savedGame.elapsedSeconds)}</time>
          </button>
        )}

        <div className={styles.sectionHeading}>
          <span>Новая игра</span>
          <i />
        </div>

        <div className={styles.difficultyList} aria-label="Выберите сложность">
          {DIFFICULTIES.map((difficulty) => (
            <button
              key={difficulty.value}
              className={styles.difficultyCard}
              onClick={() => onStart(difficulty.value)}
              disabled={isGenerating}
            >
              <span className={styles.levelBars} aria-hidden="true">
                {[1, 2, 3].map((bar) => (
                  <i key={bar} className={bar <= difficulty.bars ? styles.activeBar : ""} />
                ))}
              </span>
              <span>
                <strong>{difficulty.label}</strong>
                <small>{difficulty.description}</small>
              </span>
              <span className={styles.cardArrow} aria-hidden="true">→</span>
            </button>
          ))}
        </div>

        <label className={styles.hintSwitch}>
          <span className={styles.hintSwitchIcon}><SparkleIcon /></span>
          <span>
            <strong>Подсказки</strong>
            <small>Заполнить выбранную клетку</small>
          </span>
          <input
            type="checkbox"
            checked={settings.hintsEnabled}
            onChange={onToggleHints}
          />
          <span className={styles.switchTrack} aria-hidden="true"><i /></span>
        </label>

        {isGenerating && (
          <div className={styles.generating} role="status" aria-live="polite">
            <span className={styles.spinner} />
            <span><strong>Создаём уникальную сетку…</strong><small>Обычно это занимает меньше секунды</small></span>
          </div>
        )}
        {error && (
          <div className={styles.errorBanner} role="alert">
            {error}
          </div>
        )}
      </section>

      <footer className={styles.startFooter}>Без регистрации · Без рекламы · Работает офлайн</footer>
    </main>
  );
}

