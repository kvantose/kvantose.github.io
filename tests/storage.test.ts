import { beforeEach, describe, expect, test } from "vitest";
import { createInitialGame } from "../features/sudoku/model/sudoku.reducer";
import type { CompletedGame, PuzzleData } from "../features/sudoku/model/sudoku.types";
import {
  COMPLETED_GAMES_LIMIT,
  COMPLETED_GAMES_STORAGE_KEY,
  deserializeGame,
  loadSettings,
  normalizeCompletedGames,
  saveCompletedGame,
  SETTINGS_STORAGE_KEY,
} from "../shared/storage/sudokuStorage";

const SOLUTION = "534678912672195348198342567859761423426853791713924856961537284287419635345286179"
  .split("")
  .map(Number);

function fixture(): PuzzleData {
  const puzzle = [...SOLUTION];
  puzzle[0] = 0;
  return {
    puzzle,
    solution: SOLUTION,
    difficulty: "easy",
    puzzleId: "storage",
    puzzleKey: puzzle.join(""),
    seed: "storage",
    generatorVersion: 1,
    clueCount: 80,
    searchScore: 1,
  };
}

describe("saved game schema", () => {
  test("serializes and restores a current game", () => {
    const game = createInitialGame(fixture());
    expect(deserializeGame(JSON.stringify(game))).toEqual(game);
  });

  test("migrates schema version 1 without losing the puzzle", () => {
    const current = createInitialGame(fixture());
    const legacy = { ...current, schemaVersion: 1 } as Record<string, unknown>;
    delete legacy.puzzleKey;
    delete legacy.clueCount;
    delete legacy.searchScore;
    delete legacy.undoStack;
    delete legacy.redoStack;
    const restored = deserializeGame(JSON.stringify(legacy));
    expect(restored?.schemaVersion).toBe(2);
    expect(restored?.puzzle).toEqual(current.puzzle);
  });

  test("rejects corrupted and incompatible saves", () => {
    expect(deserializeGame("not-json")).toBeNull();
    expect(deserializeGame(JSON.stringify({ schemaVersion: 999 }))).toBeNull();
  });
});

function completed(id: string, completedAt: string): CompletedGame {
  const data = fixture();
  return {
    schemaVersion: 1,
    puzzleId: id,
    seed: data.seed,
    generatorVersion: data.generatorVersion,
    difficulty: data.difficulty,
    puzzle: [...data.puzzle],
    solution: [...data.solution],
    elapsedSeconds: 120,
    mistakes: 1,
    hintsUsed: 0,
    completedAt,
  };
}

describe("completed game history", () => {
  beforeEach(() => localStorage.removeItem(COMPLETED_GAMES_STORAGE_KEY));

  test("persists a completed game in browser storage", async () => {
    const game = completed("saved", "2026-08-12T10:00:00.000Z");
    await saveCompletedGame(game, []);
    expect(JSON.parse(localStorage.getItem(COMPLETED_GAMES_STORAGE_KEY) ?? "[]")).toEqual([game]);
  });

  test("sorts newest first and keeps the newest record for a puzzle id", () => {
    const older = completed("duplicate", "2026-01-01T10:00:00.000Z");
    const newer = completed("duplicate", "2026-02-01T10:00:00.000Z");
    const another = completed("another", "2026-01-15T10:00:00.000Z");
    expect(normalizeCompletedGames([older, another, newer])).toEqual([newer, another]);
  });

  test("evicts the oldest entries beyond the 100-game limit", () => {
    const history = Array.from({ length: COMPLETED_GAMES_LIMIT + 5 }, (_, index) =>
      completed(`game-${index}`, new Date(Date.UTC(2026, 0, index + 1)).toISOString()),
    );
    const normalized = normalizeCompletedGames(history);
    expect(normalized).toHaveLength(COMPLETED_GAMES_LIMIT);
    expect(normalized[0].puzzleId).toBe("game-104");
    expect(normalized.at(-1)?.puzzleId).toBe("game-5");
  });
});

describe("settings migration", () => {
  test("restores the block filter and defaults it to enabled for version 1.0 saves", () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ hideUsedInBox: false }));
    expect(loadSettings().hideUsedInBox).toBe(false);

    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ hintsEnabled: false }));
    expect(loadSettings().hideUsedInBox).toBe(true);
  });
});
