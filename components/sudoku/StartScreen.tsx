import type { ReactNode } from "react";
import type { AppSettings, CompletedGame, Difficulty, GameState } from "../../features/sudoku/model/sudoku.types";
import { difficultyLabels, formatGameTime, RU } from "../../shared/i18n/ru";
import { Brand } from "./Brand";
import { CompletedGameCard } from "./CompletedHistory";
import { SettingsIcon, SparkleIcon, TelegramIcon } from "./Icons";
import styles from "./Sudoku.module.css";

type Props = {
  savedGame: GameState | null;
  completedGames: CompletedGame[];
  settings: AppSettings;
  isGenerating: boolean;
  error: string | null;
  storageWarning: string | null;
  lead: ReactNode;
  seoDetails: ReactNode;
  onStart: (difficulty: Difficulty) => void;
  onContinue: () => void;
  onSettings: () => void;
  onToggleHints: () => void;
  onViewHistory: () => void;
  onOpenCompleted: (game: CompletedGame) => void;
};

export function StartScreen({
  savedGame,
  completedGames,
  settings,
  isGenerating,
  error,
  storageWarning,
  lead,
  seoDetails,
  onStart,
  onContinue,
  onSettings,
  onToggleHints,
  onViewHistory,
  onOpenCompleted,
}: Props) {
  const canContinue = savedGame && savedGame.status !== "completed";

  return (
    <main className={styles.startPage}>
      <div className={styles.ambientOne} aria-hidden="true" />
      <div className={styles.ambientTwo} aria-hidden="true" />
      <header className={styles.startHeader}>
        <Brand />
        <button className={styles.iconButton} onClick={onSettings} aria-label={RU.start.openSettings}>
          <SettingsIcon />
        </button>
      </header>

      <section className={styles.welcomeCard} aria-labelledby="welcome-title">
        {lead}

        {storageWarning && <div className={styles.warningBanner}>{storageWarning}</div>}

        {canContinue && (
          <button className={styles.continueCard} onClick={onContinue}>
            <span className={styles.continueIcon} aria-hidden="true">▶</span>
            <span>
              <small>{RU.start.unfinished}</small>
              <strong>{RU.start.continueDifficulty(difficultyLabels[savedGame.difficulty])}</strong>
            </span>
            <time>{formatGameTime(savedGame.elapsedSeconds)}</time>
          </button>
        )}

        <div className={styles.sectionHeading}>
          <span>{RU.common.newGame}</span>
          <i />
        </div>

        <div className={styles.difficultyList} aria-label={RU.start.chooseDifficulty}>
          {RU.start.difficultyOptions.map((difficulty) => (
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
            <strong>{RU.start.hintsTitle}</strong>
            <small>{RU.start.hintsDescription}</small>
          </span>
          <input type="checkbox" checked={settings.hintsEnabled} onChange={onToggleHints} />
          <span className={styles.switchTrack} aria-hidden="true"><i /></span>
        </label>

        {isGenerating && (
          <div className={styles.generating} role="status" aria-live="polite">
            <span className={styles.spinner} />
            <span><strong>{RU.start.generatingTitle}</strong><small>{RU.start.generatingDescription}</small></span>
          </div>
        )}
        {error && <div className={styles.errorBanner} role="alert">{error}</div>}
      </section>

      {completedGames.length > 0 && (
        <section className={styles.recentHistory} aria-labelledby="recent-history-title">
          <div className={styles.historySectionHeading}>
            <h2 id="recent-history-title">{RU.history.recentTitle}</h2>
            <button type="button" onClick={onViewHistory}>{RU.history.viewAll}</button>
          </div>
          <div className={styles.historyList}>
            {completedGames.slice(0, 4).map((completedGame) => (
              <CompletedGameCard key={completedGame.puzzleId} game={completedGame} onOpen={onOpenCompleted} />
            ))}
          </div>
        </section>
      )}

      <a
        className={styles.telegramCard}
        href="https://t.me/suudoku_bot"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={RU.start.telegramAccessibleName}
      >
        <span className={styles.telegramIcon}><TelegramIcon /></span>
        <span><strong>{RU.start.telegramTitle}</strong><small>{RU.start.telegramDescription}</small></span>
        <span className={styles.cardArrow} aria-hidden="true">↗</span>
      </a>

      {seoDetails}
      <footer className={styles.startFooter}>{RU.start.footer}</footer>
    </main>
  );
}
