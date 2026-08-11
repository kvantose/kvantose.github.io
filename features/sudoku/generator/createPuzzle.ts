import { hashPuzzleKey, puzzleToKey } from "../../../shared/hash/puzzleHash";
import type { Difficulty, PuzzleData } from "../model/sudoku.types";
import { isValidGrid } from "../validation/sudoku.validation";
import { createSolvedGrid } from "./createSolvedGrid";
import { createRandom, randomInteger, shuffle } from "./random";
import { analyzeSolution, countSolutions } from "./solver";

export const GENERATOR_VERSION = 1;

export const DIFFICULTY_RANGES: Record<
  Difficulty,
  { minimumClues: number; maximumClues: number }
> = {
  easy: { minimumClues: 36, maximumClues: 45 },
  medium: { minimumClues: 30, maximumClues: 35 },
  hard: { minimumClues: 24, maximumClues: 29 },
};

export type DifficultyRating = {
  difficulty: Difficulty;
  clueCount: number;
  searchScore: number;
};

/**
 * MVP rating: clue band is the primary classifier and deterministic solver
 * effort is a secondary score within that band. See README for limitations.
 */
export function rateDifficulty(puzzle: readonly number[]): DifficultyRating {
  const clueCount = puzzle.filter(Boolean).length;
  const stats = analyzeSolution(puzzle);
  const searchScore = stats.nodes + stats.backtracks * 3;
  const difficulty: Difficulty = clueCount >= 36 ? "easy" : clueCount >= 30 ? "medium" : "hard";
  return { difficulty, clueCount, searchScore };
}

function removeClues(
  solution: readonly number[],
  targetClues: number,
  seed: string,
): number[] {
  const puzzle = [...solution];
  const random = createRandom(seed);
  const cells = shuffle(Array.from({ length: 81 }, (_, index) => index), random);
  let clueCount = 81;

  for (const index of cells) {
    if (clueCount <= targetClues) break;
    const previous = puzzle[index];
    puzzle[index] = 0;
    if (countSolutions(puzzle) === 1) {
      clueCount -= 1;
    } else {
      puzzle[index] = previous;
    }
  }
  return puzzle;
}

export function createPuzzle(difficulty: Difficulty, seed: string): PuzzleData {
  const range = DIFFICULTY_RANGES[difficulty];
  const targetRandom = createRandom(`${GENERATOR_VERSION}:${difficulty}:${seed}:target`);
  const target = randomInteger(range.minimumClues, range.maximumClues, targetRandom);
  let bestPuzzle: number[] | null = null;
  let bestSolution: number[] | null = null;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const attemptSeed = `${GENERATOR_VERSION}:${difficulty}:${seed}:${attempt}`;
    const solution = createSolvedGrid(`${attemptSeed}:solution`);
    const puzzle = removeClues(solution, target, `${attemptSeed}:removal`);
    const clueCount = puzzle.filter(Boolean).length;

    if (!bestPuzzle || clueCount < bestPuzzle.filter(Boolean).length) {
      bestPuzzle = puzzle;
      bestSolution = solution;
    }

    if (
      clueCount >= range.minimumClues &&
      clueCount <= range.maximumClues &&
      isValidGrid(solution, true) &&
      countSolutions(puzzle) === 1
    ) {
      const rating = rateDifficulty(puzzle);
      const puzzleKey = puzzleToKey(puzzle);
      return {
        puzzle,
        solution,
        difficulty: rating.difficulty,
        puzzleId: hashPuzzleKey(puzzleKey),
        puzzleKey,
        seed,
        generatorVersion: GENERATOR_VERSION,
        clueCount: rating.clueCount,
        searchScore: rating.searchScore,
      };
    }
  }

  if (bestPuzzle && bestSolution && countSolutions(bestPuzzle) === 1) {
    throw new Error(
      `Could not reach the ${difficulty} clue range (best: ${bestPuzzle.filter(Boolean).length}).`,
    );
  }
  throw new Error("Could not generate a puzzle with a unique solution.");
}

