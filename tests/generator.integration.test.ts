import { describe, expect, test } from "vitest";
import { createPuzzle } from "../features/sudoku/generator/createPuzzle";
import { countSolutions } from "../features/sudoku/generator/solver";

describe("generator integration", () => {
  test("generates 200 unique, exactly-solvable puzzles", () => {
    const keys = new Set<string>();
    const difficulties = ["easy", "medium", "hard"] as const;

    for (let index = 0; index < 200; index += 1) {
      const difficulty = difficulties[index % difficulties.length];
      const puzzle = createPuzzle(difficulty, `bulk-${index}`);
      expect(countSolutions(puzzle.puzzle)).toBe(1);
      expect(keys.has(puzzle.puzzleKey)).toBe(false);
      keys.add(puzzle.puzzleKey);
    }

    expect(keys.size).toBe(200);
  });
});

