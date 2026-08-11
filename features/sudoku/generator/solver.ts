import { getBox, getColumn, getRow } from "../validation/sudoku.validation";

const ALL_DIGITS_MASK = 0b1111111110;

type SolverContext = {
  grid: number[];
  rowMasks: number[];
  columnMasks: number[];
  boxMasks: number[];
};

export type SolveStats = {
  solved: boolean;
  nodes: number;
  backtracks: number;
};

function createContext(source: readonly number[]): SolverContext | null {
  if (
    source.length !== 81 ||
    source.some((value) => !Number.isInteger(value) || value < 0 || value > 9)
  ) {
    return null;
  }

  const context: SolverContext = {
    grid: [...source],
    rowMasks: Array(9).fill(0),
    columnMasks: Array(9).fill(0),
    boxMasks: Array(9).fill(0),
  };

  for (let index = 0; index < 81; index += 1) {
    const value = context.grid[index];
    if (value === 0) continue;
    const bit = 1 << value;
    const row = getRow(index);
    const column = getColumn(index);
    const box = getBox(index);
    if (
      context.rowMasks[row] & bit ||
      context.columnMasks[column] & bit ||
      context.boxMasks[box] & bit
    ) {
      return null;
    }
    context.rowMasks[row] |= bit;
    context.columnMasks[column] |= bit;
    context.boxMasks[box] |= bit;
  }

  return context;
}

function candidatesMask(context: SolverContext, index: number): number {
  return (
    ALL_DIGITS_MASK &
    ~(
      context.rowMasks[getRow(index)] |
      context.columnMasks[getColumn(index)] |
      context.boxMasks[getBox(index)]
    )
  );
}

function bitCount(mask: number): number {
  let value = mask;
  let count = 0;
  while (value) {
    value &= value - 1;
    count += 1;
  }
  return count;
}

function findBestEmpty(context: SolverContext): { index: number; mask: number } | null {
  let bestIndex = -1;
  let bestMask = 0;
  let bestCount = 10;

  for (let index = 0; index < 81; index += 1) {
    if (context.grid[index] !== 0) continue;
    const mask = candidatesMask(context, index);
    const count = bitCount(mask);
    if (count === 0) return { index, mask: 0 };
    if (count < bestCount) {
      bestIndex = index;
      bestMask = mask;
      bestCount = count;
      if (count === 1) break;
    }
  }

  return bestIndex === -1 ? null : { index: bestIndex, mask: bestMask };
}

function setCell(context: SolverContext, index: number, value: number): void {
  const bit = 1 << value;
  context.grid[index] = value;
  context.rowMasks[getRow(index)] |= bit;
  context.columnMasks[getColumn(index)] |= bit;
  context.boxMasks[getBox(index)] |= bit;
}

function clearCell(context: SolverContext, index: number, value: number): void {
  const bitMask = ~(1 << value);
  context.grid[index] = 0;
  context.rowMasks[getRow(index)] &= bitMask;
  context.columnMasks[getColumn(index)] &= bitMask;
  context.boxMasks[getBox(index)] &= bitMask;
}

/** Returns 0, 1, or 2, where 2 means "two or more". Never mutates input. */
export function countSolutions(source: readonly number[]): 0 | 1 | 2 {
  const createdContext = createContext(source);
  if (!createdContext) return 0;
  const context = createdContext;
  let solutions = 0;

  function search(): void {
    if (solutions >= 2) return;
    const empty = findBestEmpty(context);
    if (!empty) {
      solutions += 1;
      return;
    }
    if (empty.mask === 0) return;

    for (let value = 1; value <= 9 && solutions < 2; value += 1) {
      if (!(empty.mask & (1 << value))) continue;
      setCell(context, empty.index, value);
      search();
      clearCell(context, empty.index, value);
    }
  }

  search();
  return Math.min(2, solutions) as 0 | 1 | 2;
}

/** Solves one branch and reports search effort used by the MVP difficulty rater. */
export function analyzeSolution(source: readonly number[]): SolveStats {
  const createdContext = createContext(source);
  const stats: SolveStats = { solved: false, nodes: 0, backtracks: 0 };
  if (!createdContext) return stats;
  const context = createdContext;

  function search(): boolean {
    const empty = findBestEmpty(context);
    if (!empty) return true;
    if (empty.mask === 0) return false;

    for (let value = 1; value <= 9; value += 1) {
      if (!(empty.mask & (1 << value))) continue;
      stats.nodes += 1;
      setCell(context, empty.index, value);
      if (search()) return true;
      clearCell(context, empty.index, value);
      stats.backtracks += 1;
    }
    return false;
  }

  stats.solved = search();
  return stats;
}
