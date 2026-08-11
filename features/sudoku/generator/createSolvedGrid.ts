import { createRandom, shuffle } from "./random";

/**
 * Builds a solved grid from the canonical Sudoku pattern, then applies seeded
 * digit, band, stack, row and column permutations. Every returned grid is valid.
 */
export function createSolvedGrid(seed: string): number[] {
  const random = createRandom(seed);
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random);
  const bands = shuffle([0, 1, 2], random);
  const stacks = shuffle([0, 1, 2], random);
  const rows = bands.flatMap((band) =>
    shuffle([0, 1, 2], random).map((row) => band * 3 + row),
  );
  const columns = stacks.flatMap((stack) =>
    shuffle([0, 1, 2], random).map((column) => stack * 3 + column),
  );

  return rows.flatMap((row) =>
    columns.map((column) => digits[(row * 3 + Math.floor(row / 3) + column) % 9]),
  );
}

