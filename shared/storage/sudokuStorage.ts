import {
  GAME_SCHEMA_VERSION,
} from "../../features/sudoku/model/sudoku.reducer";
import type {
  AppSettings,
  GameSnapshot,
  GameState,
  PuzzleHistoryItem,
} from "../../features/sudoku/model/sudoku.types";

export const GAME_STORAGE_KEY = "sudoku.current.v2";
export const SETTINGS_STORAGE_KEY = "sudoku.settings.v1";
export const HISTORY_STORAGE_KEY = "sudoku.history.v1";

export const DEFAULT_SETTINGS: AppSettings = {
  sound: false,
  highlightMatches: true,
  errorMode: "conflicts",
  autoRemoveNotes: true,
  theme: "system",
  hintsEnabled: true,
};

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function isGrid(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === 81 &&
    value.every((cell) => Number.isInteger(cell) && cell >= 0 && cell <= 9)
  );
}

function isNotes(value: unknown): value is number[][] {
  return (
    Array.isArray(value) &&
    value.length === 81 &&
    value.every(
      (notes) =>
        Array.isArray(notes) &&
        notes.length <= 9 &&
        notes.every((note) => Number.isInteger(note) && note >= 1 && note <= 9),
    )
  );
}

function isSnapshot(value: unknown): value is GameSnapshot {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as Partial<GameSnapshot>;
  return (
    isGrid(snapshot.values) &&
    isNotes(snapshot.notes) &&
    Array.isArray(snapshot.hintedCells) &&
    snapshot.hintedCells.every((cell) => Number.isInteger(cell) && cell >= 0 && cell < 81) &&
    Number.isInteger(snapshot.mistakes) &&
    Number.isInteger(snapshot.hintsUsed)
  );
}

function migrateGame(candidate: Record<string, unknown>): Record<string, unknown> {
  if (candidate.schemaVersion === 1) {
    return {
      ...candidate,
      schemaVersion: GAME_SCHEMA_VERSION,
      puzzleKey: candidate.puzzleKey ?? (candidate.puzzle as number[] | undefined)?.join(""),
      clueCount:
        candidate.clueCount ?? (candidate.puzzle as number[] | undefined)?.filter(Boolean).length,
      searchScore: candidate.searchScore ?? 0,
      selectedCell: candidate.selectedCell ?? 0,
      noteMode: candidate.noteMode ?? false,
      undoStack: candidate.undoStack ?? [],
      redoStack: candidate.redoStack ?? [],
    };
  }
  return candidate;
}

export function deserializeGame(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const game = migrateGame(parsed as Record<string, unknown>) as Partial<GameState>;
    if (
      game.schemaVersion !== GAME_SCHEMA_VERSION ||
      typeof game.generatorVersion !== "number" ||
      typeof game.puzzleId !== "string" ||
      typeof game.puzzleKey !== "string" ||
      typeof game.seed !== "string" ||
      !["easy", "medium", "hard"].includes(game.difficulty ?? "") ||
      !isGrid(game.puzzle) ||
      !isGrid(game.solution) ||
      !isGrid(game.values) ||
      !isNotes(game.notes) ||
      !Array.isArray(game.hintedCells) ||
      !game.hintedCells.every((cell) => Number.isInteger(cell) && cell >= 0 && cell < 81) ||
      !Number.isInteger(game.elapsedSeconds) ||
      !Number.isInteger(game.mistakes) ||
      !Number.isInteger(game.hintsUsed) ||
      !["playing", "paused", "completed"].includes(game.status ?? "") ||
      !Number.isInteger(game.selectedCell) ||
      typeof game.noteMode !== "boolean" ||
      !Array.isArray(game.undoStack) ||
      !game.undoStack.every(isSnapshot) ||
      !Array.isArray(game.redoStack) ||
      !game.redoStack.every(isSnapshot) ||
      typeof game.updatedAt !== "string"
    ) {
      return null;
    }
    return game as GameState;
  } catch {
    return null;
  }
}

export function loadGame(): { game: GameState | null; corrupted: boolean } {
  const storage = getStorage();
  if (!storage) return { game: null, corrupted: false };
  try {
    const raw = storage.getItem(GAME_STORAGE_KEY);
    if (!raw) return { game: null, corrupted: false };
    const game = deserializeGame(raw);
    return { game, corrupted: game === null };
  } catch {
    return { game: null, corrupted: true };
  }
}

export function saveGame(game: GameState): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(GAME_STORAGE_KEY, JSON.stringify(game));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedGame(): void {
  try {
    getStorage()?.removeItem(GAME_STORAGE_KEY);
  } catch {
    // Storage is optional; the in-memory game continues to work.
  }
}

export function loadSettings(): AppSettings {
  const storage = getStorage();
  if (!storage) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(storage.getItem(SETTINGS_STORAGE_KEY) ?? "null") as
      | Partial<AppSettings>
      | null;
    if (!parsed || typeof parsed !== "object") return DEFAULT_SETTINGS;
    return {
      sound: typeof parsed.sound === "boolean" ? parsed.sound : DEFAULT_SETTINGS.sound,
      highlightMatches:
        typeof parsed.highlightMatches === "boolean"
          ? parsed.highlightMatches
          : DEFAULT_SETTINGS.highlightMatches,
      errorMode: ["conflicts", "instant"].includes(parsed.errorMode ?? "")
        ? (parsed.errorMode as AppSettings["errorMode"])
        : DEFAULT_SETTINGS.errorMode,
      autoRemoveNotes:
        typeof parsed.autoRemoveNotes === "boolean"
          ? parsed.autoRemoveNotes
          : DEFAULT_SETTINGS.autoRemoveNotes,
      theme: ["system", "light", "dark"].includes(parsed.theme ?? "")
        ? (parsed.theme as AppSettings["theme"])
        : DEFAULT_SETTINGS.theme,
      hintsEnabled:
        typeof parsed.hintsEnabled === "boolean"
          ? parsed.hintsEnabled
          : DEFAULT_SETTINGS.hintsEnabled,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): boolean {
  try {
    getStorage()?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    return Boolean(getStorage());
  } catch {
    return false;
  }
}

export function loadPuzzleHistory(): PuzzleHistoryItem[] {
  try {
    const parsed = JSON.parse(getStorage()?.getItem(HISTORY_STORAGE_KEY) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PuzzleHistoryItem =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as PuzzleHistoryItem).id === "string" &&
        typeof (item as PuzzleHistoryItem).puzzleKey === "string" &&
        ["easy", "medium", "hard"].includes((item as PuzzleHistoryItem).difficulty) &&
        typeof (item as PuzzleHistoryItem).playedAt === "string" &&
        typeof (item as PuzzleHistoryItem).completed === "boolean",
    );
  } catch {
    return [];
  }
}

export function rememberPuzzle(item: PuzzleHistoryItem): void {
  try {
    const history = loadPuzzleHistory();
    const next = [item, ...history.filter((entry) => entry.puzzleKey !== item.puzzleKey)].slice(0, 500);
    getStorage()?.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Repeat protection is best-effort when storage is unavailable.
  }
}

