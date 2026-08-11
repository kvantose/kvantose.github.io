import { describe, expect, test } from "vitest";
import { createInitialGame } from "../features/sudoku/model/sudoku.reducer";
import type { PuzzleData } from "../features/sudoku/model/sudoku.types";
import { deserializeGame } from "../shared/storage/sudokuStorage";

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

