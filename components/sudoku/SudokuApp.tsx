"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createInitialGame,
  sudokuReducer,
  type GameAction,
} from "../../features/sudoku/model/sudoku.reducer";
import { isDigitBlockedInSelectedBox } from "../../features/sudoku/model/sudoku.selectors";
import type {
  AppSettings,
  CompletedGame,
  Difficulty,
  GameState,
} from "../../features/sudoku/model/sudoku.types";
import { generateInWorker } from "../../features/sudoku/worker/generateInWorker";
import { RU } from "../../shared/i18n/ru";
import {
  clearSavedGame,
  DEFAULT_SETTINGS,
  loadCompletedGames,
  loadGame,
  loadPuzzleHistory,
  loadSettings,
  rememberPuzzle,
  saveCompletedGame,
  saveGame,
  saveSettings,
} from "../../shared/storage/sudokuStorage";
import { CompletionDialog } from "./CompletionDialog";
import { CompletedGameScreen, HistoryScreen } from "./CompletedHistory";
import { ConfirmationDialog } from "./ConfirmationDialog";
import { GameScreen } from "./GameScreen";
import { SettingsDialog } from "./SettingsDialog";
import { StartScreen } from "./StartScreen";
import styles from "./Sudoku.module.css";

type Screen = "home" | "game" | "history" | "completed";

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
    // Звуковой отклик необязателен и не должен мешать игре.
  }
}

export function SudokuApp({ lead, seoDetails }: { lead: ReactNode; seoDetails: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<Screen>("home");
  const [game, setGame] = useState<GameState | null>(null);
  const [savedGame, setSavedGame] = useState<GameState | null>(null);
  const [completedGames, setCompletedGames] = useState<CompletedGame[]>([]);
  const [selectedCompleted, setSelectedCompleted] = useState<CompletedGame | null>(null);
  const [completedBackTarget, setCompletedBackTarget] = useState<"home" | "history">("home");
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingDifficulty, setPendingDifficulty] = useState<Difficulty | null>(null);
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
      if (restored.corrupted) setStorageWarning(RU.announcements.corruptedSave);
      setHydrated(true);
    }, 0);
    loadCompletedGames().then(setCompletedGames);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    if (hydrated && !saveSettings(settings)) {
      const timeout = window.setTimeout(() => setStorageWarning(RU.announcements.settingsNotSaved), 0);
      return () => window.clearTimeout(timeout);
    }
  }, [hydrated, settings]);

  useEffect(() => {
    if (!game) return;
    const timeout = window.setTimeout(() => {
      if (!saveGame(game)) setStorageWarning(RU.announcements.gameNotSaved);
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
    const completedAt = new Date().toISOString();
    const completedGame: CompletedGame = {
      schemaVersion: 1,
      puzzleId: game.puzzleId,
      seed: game.seed,
      generatorVersion: game.generatorVersion,
      difficulty: game.difficulty,
      puzzle: [...game.puzzle],
      solution: [...game.solution],
      elapsedSeconds: game.elapsedSeconds,
      mistakes: game.mistakes,
      hintsUsed: game.hintsUsed,
      completedAt,
    };
    rememberPuzzle({
      id: game.puzzleId,
      puzzleKey: game.puzzleKey,
      difficulty: game.difficulty,
      playedAt: completedAt,
      completed: true,
    });
    saveCompletedGame(completedGame)
      .then(setCompletedGames)
      .catch(() => setStorageWarning(RU.announcements.historyNotSaved));
    setAnnouncement(RU.announcements.completed);
  }, [game]);

  async function startGame(difficulty: Difficulty): Promise<void> {
    if (generationLock.current) return;
    generationLock.current = true;
    setIsGenerating(true);
    setGenerationError(null);
    setAnnouncement(RU.announcements.generating);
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
      setAnnouncement(RU.announcements.generated);
    } catch {
      setGenerationError(RU.announcements.generationFailed);
      setAnnouncement(RU.announcements.generationFailed);
    } finally {
      generationLock.current = false;
      setIsGenerating(false);
    }
  }

  function requestStart(difficulty: Difficulty): void {
    if (savedGame && savedGame.status !== "completed") {
      setPendingDifficulty(difficulty);
      return;
    }
    void startGame(difficulty);
  }

  function confirmStart(): void {
    const difficulty = pendingDifficulty;
    setPendingDifficulty(null);
    clearSavedGame();
    setSavedGame(null);
    if (difficulty) void startGame(difficulty);
  }

  function continueGame(): void {
    if (!savedGame || savedGame.status === "completed") return;
    setGame(savedGame);
    setScreen("game");
    setAnnouncement(savedGame.status === "paused" ? RU.announcements.restoredPaused : RU.announcements.restored);
  }

  function enterDigit(value: number): void {
    if (!game || game.status !== "playing") return;
    const index = game.selectedCell;
    if (game.puzzle[index] !== 0) {
      setAnnouncement(RU.announcements.givenLocked);
      return;
    }
    if (game.noteMode) {
      dispatch({ type: "toggle-note", index, value });
      setAnnouncement(RU.announcements.noteChanged(value));
    } else {
      if (isDigitBlockedInSelectedBox(game, settings, value)) {
        setAnnouncement(RU.announcements.valueBlocked(value));
        return;
      }
      dispatch({ type: "set-value", index, value, settings });
      setAnnouncement(
        settings.errorMode === "instant" && value !== game.solution[index]
          ? RU.announcements.valueError(value)
          : RU.announcements.valueEntered(value),
      );
    }
    if (settings.sound) playInputSound();
  }

  function deleteValue(): void {
    if (!game || game.status !== "playing") return;
    if (game.puzzle[game.selectedCell] !== 0) {
      setAnnouncement(RU.announcements.givenDelete);
      return;
    }
    dispatch({ type: "delete", index: game.selectedCell });
    setAnnouncement(RU.announcements.cellCleared);
  }

  function useHint(): void {
    if (!game || game.status !== "playing") return;
    if (!settings.hintsEnabled) {
      setAnnouncement(RU.announcements.hintsOff);
      return;
    }
    const index = game.selectedCell;
    if (game.puzzle[index] !== 0 || game.values[index] === game.solution[index]) {
      setAnnouncement(RU.announcements.chooseEditable);
      return;
    }
    dispatch({ type: "hint", index, autoRemoveNotes: settings.autoRemoveNotes });
    setAnnouncement(RU.announcements.hintValue(game.solution[index]));
  }

  function goHome(): void {
    if (game) setSavedGame(game);
    setScreen("home");
  }

  function finishCompletion(): void {
    clearSavedGame();
    setSavedGame(null);
    setGame(null);
    setScreen("home");
  }

  function openCompleted(completedGame: CompletedGame, from: "home" | "history"): void {
    setSelectedCompleted(completedGame);
    setCompletedBackTarget(from);
    setScreen("completed");
  }

  let content: ReactNode;
  if (screen === "history") {
    content = (
      <HistoryScreen
        games={completedGames}
        onBack={() => setScreen("home")}
        onOpen={(completedGame) => openCompleted(completedGame, "history")}
      />
    );
  } else if (screen === "completed" && selectedCompleted) {
    content = (
      <CompletedGameScreen
        game={selectedCompleted}
        onBack={() => setScreen(completedBackTarget)}
        onPlaySimilar={() => requestStart(selectedCompleted.difficulty)}
      />
    );
  } else if (screen === "game" && game) {
    content = (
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
    );
  } else {
    content = (
      <StartScreen
        savedGame={savedGame}
        completedGames={completedGames}
        settings={settings}
        isGenerating={isGenerating}
        error={generationError}
        storageWarning={storageWarning}
        lead={lead}
        seoDetails={seoDetails}
        onStart={requestStart}
        onContinue={continueGame}
        onSettings={() => setSettingsOpen(true)}
        onToggleHints={() => setSettings({ ...settings, hintsEnabled: !settings.hintsEnabled })}
        onViewHistory={() => setScreen("history")}
        onOpenCompleted={(completedGame) => openCompleted(completedGame, "home")}
      />
    );
  }

  return (
    <>
      {content}

      {settingsOpen && (
        <SettingsDialog settings={settings} onChange={setSettings} onClose={() => setSettingsOpen(false)} />
      )}

      {pendingDifficulty && (
        <ConfirmationDialog onConfirm={confirmStart} onCancel={() => setPendingDifficulty(null)} />
      )}

      {game?.status === "completed" && screen === "game" && (
        <CompletionDialog game={game} onNewGame={finishCompletion} />
      )}

      <div className={styles.srOnly} aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </>
  );
}
