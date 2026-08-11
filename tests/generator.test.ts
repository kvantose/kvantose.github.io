import { describe, expect, test } from "vitest";
import { createPuzzle, DIFFICULTY_RANGES } from "../features/sudoku/generator/createPuzzle";
import { createSolvedGrid } from "../features/sudoku/generator/createSolvedGrid";
import { countSolutions } from "../features/sudoku/generator/solver";
import { isValidGrid } from "../features/sudoku/validation/sudoku.validation";

const UNIQUE_PUZZLE = "530070000600195000098000060800060003400803001700020006060000280000419005000080079"
  .split("")
  .map(Number);

describe("Sudoku generator and solver", () => {
  test("creates a complete valid grid reproducibly", () => {
    const first = createSolvedGrid("same-seed");
    const second = createSolvedGrid("same-seed");
    expect(first).toEqual(second);
    expect(first).toHaveLength(81);
    expect(isValidGrid(first, true)).toBe(true);
  });

  test("counts zero, one and multiple solutions and does not mutate input", () => {
    const impossible = [...UNIQUE_PUZZLE];
    impossible[1] = 5;
    const untouched = [...UNIQUE_PUZZLE];
    expect(countSolutions(impossible)).toBe(0);
    expect(countSolutions(UNIQUE_PUZZLE)).toBe(1);
    expect(countSolutions(Array(81).fill(0))).toBe(2);
    expect(UNIQUE_PUZZLE).toEqual(untouched);
  });

  test.each(["easy", "medium", "hard"] as const)(
    "creates a unique %s puzzle inside its clue range",
    (difficulty) => {
      const puzzle = createPuzzle(difficulty, `range-${difficulty}`);
      const range = DIFFICULTY_RANGES[difficulty];
      expect(puzzle.difficulty).toBe(difficulty);
      expect(puzzle.clueCount).toBeGreaterThanOrEqual(range.minimumClues);
      expect(puzzle.clueCount).toBeLessThanOrEqual(range.maximumClues);
      expect(countSolutions(puzzle.puzzle)).toBe(1);
      expect(isValidGrid(puzzle.solution, true)).toBe(true);
    },
  );

  test("recreates the same puzzle from version, difficulty and seed", () => {
    const first = createPuzzle("medium", "reproducible-seed");
    const second = createPuzzle("medium", "reproducible-seed");
    expect(first.puzzle).toEqual(second.puzzle);
    expect(first.solution).toEqual(second.solution);
    expect(first.puzzleId).toBe(second.puzzleId);
  });
});

