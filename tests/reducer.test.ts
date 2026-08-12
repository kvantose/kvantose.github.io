import { describe, expect, test } from "vitest";
import { createInitialGame, sudokuReducer } from "../features/sudoku/model/sudoku.reducer";
import type { AppSettings, PuzzleData } from "../features/sudoku/model/sudoku.types";

const SOLUTION = "534678912672195348198342567859761423426853791713924856961537284287419635345286179"
  .split("")
  .map(Number);

const SETTINGS: AppSettings = {
  sound: false,
  highlightMatches: true,
  errorMode: "conflicts",
  autoRemoveNotes: true,
  theme: "system",
  hintsEnabled: true,
  hideUsedInBox: true,
};

function puzzleWithEmptyCells(...emptyCells: number[]): PuzzleData {
  const puzzle = [...SOLUTION];
  emptyCells.forEach((index) => (puzzle[index] = 0));
  return {
    puzzle,
    solution: [...SOLUTION],
    difficulty: "easy",
    puzzleId: "fixture",
    puzzleKey: puzzle.join(""),
    seed: "fixture",
    generatorVersion: 1,
    clueCount: 81 - emptyCells.length,
    searchScore: 0,
  };
}

describe("Sudoku game reducer", () => {
  test("protects given cells", () => {
    const game = createInitialGame(puzzleWithEmptyCells(0));
    const next = sudokuReducer(game, { type: "set-value", index: 1, value: 9, settings: SETTINGS });
    expect(next).toBe(game);
    expect(next.values[1]).toBe(SOLUTION[1]);
  });

  test("toggles notes and clears the entered value from peer notes", () => {
    let game = createInitialGame(puzzleWithEmptyCells(0, 1));
    game = sudokuReducer(game, { type: "toggle-note", index: 1, value: 5 });
    game = sudokuReducer(game, { type: "toggle-note", index: 1, value: 7 });
    game = sudokuReducer(game, { type: "set-value", index: 0, value: 5, settings: SETTINGS });
    expect(game.notes[1]).toEqual([7]);

    game = sudokuReducer(game, { type: "undo" });
    expect(game.values[0]).toBe(0);
    expect(game.notes[1]).toEqual([5, 7]);

    game = sudokuReducer(game, { type: "redo" });
    expect(game.values[0]).toBe(5);
    expect(game.notes[1]).toEqual([7]);
  });

  test("repeated note input removes the note", () => {
    let game = createInitialGame(puzzleWithEmptyCells(0));
    game = sudokuReducer(game, { type: "toggle-note", index: 0, value: 3 });
    game = sudokuReducer(game, { type: "toggle-note", index: 0, value: 3 });
    expect(game.notes[0]).toEqual([]);
  });

  test("deletes a user value and restores it with undo", () => {
    let game = createInitialGame(puzzleWithEmptyCells(0));
    game = sudokuReducer(game, { type: "set-value", index: 0, value: 4, settings: SETTINGS });
    game = sudokuReducer(game, { type: "delete", index: 0 });
    expect(game.values[0]).toBe(0);
    game = sudokuReducer(game, { type: "undo" });
    expect(game.values[0]).toBe(4);
  });

  test("detects completion after the final correct value", () => {
    const game = createInitialGame(puzzleWithEmptyCells(0));
    const complete = sudokuReducer(game, { type: "set-value", index: 0, value: 5, settings: SETTINGS });
    expect(complete.status).toBe("completed");
  });
});
