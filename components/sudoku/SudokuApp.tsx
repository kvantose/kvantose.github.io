"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createInitialGame,
  sudokuReducer,
  type GameAction,
} from "../../features/sudoku/model/sudoku.reducer";
import type {
  AppSettings,
  Difficulty,
  GameState,
} from "../../features/sudoku/model/sudoku.types";
import { generateInWorker } from "../../features/sudoku/worker/generateInWorker";
import {
  DEFAULT_SETTINGS,
  loadGame,
  loadPuzzleHistory,
  loadSettings,
  rememberPuzzle,
  saveGame,
  saveSettings,
} from "../../shared/storage/sudokuStorage";
import { CompletionDialog } from "./CompletionDialog";
import { GameScreen } from "./GameScreen";
import { SettingsDialog } from "./SettingsDialog";
import { StartScreen } from "./StartScreen";
import styles from "./Sudoku.module.css";

function createSeed(): string {
  try {
    const values = new Uint32Array(3);
    crypto.getRandomValues(values);
    return Array.from(values, (value) => value.toString(36)).join("-");
  } catch {
    return `${Date.now().toString(36)}-${performance.now().toString(36)}`;
  }
}

function playInputSound(): void {
  try {
    const context = new window.AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 440;
    gain.gain.setValueAtTime(0.025, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.06);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.06);
    oscillator.addEventListener("ended", () => void context.close());
  } catch {
    // Audio feedback is optional and must never interrupt the game.
  }
}

export function SudokuApp() {
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<"home" | "game">("home");
  const [game, setGame] = useState<GameState | null>(null);
  const [savedGame, setSavedGame] = useState<GameState | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const generationLock = useRef(false);
  const recordedCompletion = useRef<string | null>(null);
  const gameStatus = game?.status;

  const dispatch = useCallback((action: GameAction) => {
    setGame((current) => (current ? sudokuReducer(current, action) : current));
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const restored = loadGame();
      setSavedGame(restored.game);
      setSettings(loadSettings());
      if (restored.corrupted) {
        setStorageWarning("Старое сохранение повреждено или несовместимо. Начните новую игру.");
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    if (hydrated && !saveSettings(settings)) {
      const timeout = window.setTimeout(
        () => setStorageWarning("Локальное хранилище недоступно — настройки действуют только в этой вкладке."),
        0,
      );
      return () => window.clearTimeout(timeout);
    }
  }, [hydrated, settings]);

  useEffect(() => {
    if (!game) return;
    const timeout = window.setTimeout(() => {
      if (!saveGame(game)) {
        setStorageWarning("Не удалось сохранить прогресс. Не закрывайте эту вкладку.");
      }
    }, 200);
    return () => window.clearTimeout(timeout);
  }, [game]);

  useEffect(() => {
    if (gameStatus !== "playing") return;
    const timer = window.setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => window.clearInterval(timer);
  }, [dispatch, gameStatus]);

  useEffect(() => {
    function handleVisibility(): void {
      if (document.hidden) dispatch({ type: "pause" });
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [dispatch]);

  useEffect(() => {
    if (!game || game.status !== "completed" || recordedCompletion.current === game.puzzleId) return;
    recordedCompletion.current = game.puzzleId;
    rememberPuzzle({
      id: game.puzzleId,
      puzzleKey: game.puzzleKey,
      difficulty: game.difficulty,
      playedAt: new Date().toISOString(),
      completed: true,
    });
    setAnnouncement("Головоломка решена. Открыта статистика партии.");
  }, [game]);

  async function startGame(difficulty: Difficulty): Promise<void> {
    if (generationLock.current) return;
    generationLock.current = true;
    setIsGenerating(true);
    setGenerationError(null);
    setAnnouncement("Генерируется новая головоломка.");
    try {
      const history = loadPuzzleHistory();
      const puzzle = await generateInWorker({
        difficulty,
        seed: createSeed(),
        excludedPuzzleKeys: history.map((item) => item.puzzleKey),
      });
      const nextGame = createInitialGame(puzzle);
      rememberPuzzle({
        id: puzzle.puzzleId,
        puzzleKey: puzzle.puzzleKey,
        difficulty: puzzle.difficulty,
        playedAt: new Date().toISOString(),
        completed: false,
      });
      recordedCompletion.current = null;
      setGame(nextGame);
      setSavedGame(nextGame);
      setScreen("game");
      setAnnouncement("Головоломка готова. Таймер запущен.");
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? `${error.message} Нажмите на уровень, чтобы попробовать ещё раз.`
          : "Не удалось создать головоломку. Попробуйте ещё раз.",
      );
      setAnnouncement("Ошибка генерации головоломки.");
    } finally {
      generationLock.current = false;
      setIsGenerating(false);
    }
  }

  function continueGame(): void {
    if (!savedGame || savedGame.status === "completed") return;
    setGame(savedGame);
    setScreen("game");
    setAnnouncement(savedGame.status === "paused" ? "Игра восстановлена на паузе." : "Игра восстановлена.");
  }

  function enterDigit(value: number): void {
    if (!game || game.status !== "playing") return;
    const index = game.selectedCell;
    if (game.puzzle[index] !== 0) {
      setAnnouncement("Это исходная цифра, её нельзя изменить.");
      return;
    }
    if (game.noteMode) {
      dispatch({ type: "toggle-note", index, value });
      setAnnouncement(`Заметка ${value} изменена.`);
    } else {
      dispatch({ type: "set-value", index, value, settings });
      setAnnouncement(
        settings.errorMode === "instant" && value !== game.solution[index]
          ? `Введено ${value}. Ошибка.`
          : `Введено ${value}.`,
      );
    }
    if (settings.sound) playInputSound();
  }

  function deleteValue(): void {
    if (!game || game.status !== "playing") return;
    if (game.puzzle[game.selectedCell] !== 0) {
      setAnnouncement("Исходную цифру нельзя стереть.");
      return;
    }
    dispatch({ type: "delete", index: game.selectedCell });
    setAnnouncement("Клетка очищена.");
  }

  function useHint(): void {
    if (!game || game.status !== "playing") return;
    if (!settings.hintsEnabled) {
      setAnnouncement("Подсказки выключены в настройках.");
      return;
    }
    const index = game.selectedCell;
    if (game.puzzle[index] !== 0 || game.values[index] === game.solution[index]) {
      setAnnouncement("Выберите пустую редактируемую клетку.");
      return;
    }
    dispatch({ type: "hint", index, autoRemoveNotes: settings.autoRemoveNotes });
    setAnnouncement(`Подсказка: в клетке ${game.solution[index]}.`);
  }

  function goHome(): void {
    if (game) setSavedGame(game);
    setScreen("home");
  }

  function newGameAfterCompletion(): void {
    setSavedGame(null);
    setGame(null);
    setScreen("home");
  }

  if (!hydrated) {
    return (
      <main className={styles.loadingPage} aria-live="polite">
        <span className={styles.spinner} />
        <span>Подготавливаем судоку…</span>
      </main>
    );
  }

  return (
    <>
      {screen === "home" || !game ? (
        <StartScreen
          savedGame={savedGame}
          settings={settings}
          isGenerating={isGenerating}
          error={generationError}
          storageWarning={storageWarning}
          onStart={startGame}
          onContinue={continueGame}
          onSettings={() => setSettingsOpen(true)}
          onToggleHints={() => setSettings({ ...settings, hintsEnabled: !settings.hintsEnabled })}
        />
      ) : (
        <GameScreen
          game={game}
          settings={settings}
          onHome={goHome}
          onSettings={() => setSettingsOpen(true)}
          onSelect={(index) => dispatch({ type: "select", index })}
          onDigit={enterDigit}
          onDelete={deleteValue}
          onToggleNotes={() => dispatch({ type: "toggle-note-mode" })}
          onUndo={() => dispatch({ type: "undo" })}
          onRedo={() => dispatch({ type: "redo" })}
          onHint={useHint}
          onPause={() => dispatch({ type: "pause" })}
          onResume={() => dispatch({ type: "resume" })}
        />
      )}

      {settingsOpen && (
        <SettingsDialog
          settings={settings}
          onChange={setSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {game?.status === "completed" && screen === "game" && (
        <CompletionDialog game={game} onNewGame={newGameAfterCompletion} />
      )}

      <div className={styles.srOnly} aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </>
  );
}
