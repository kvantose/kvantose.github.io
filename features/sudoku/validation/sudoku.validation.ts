import type { SudokuGrid } from "../model/sudoku.types";

export const GRID_SIZE = 81;

export function getRow(index: number): number {
  return Math.floor(index / 9);
}

export function getColumn(index: number): number {
  return index % 9;
}

export function getBox(index: number): number {
  return Math.floor(getRow(index) / 3) * 3 + Math.floor(getColumn(index) / 3);
}

export function getUsedValuesInBox(grid: readonly number[], index: number): Set<number> {
  const values = new Set<number>();
  if (grid.length !== GRID_SIZE || index < 0 || index >= GRID_SIZE) return values;
  const box = getBox(index);
  for (let candidate = 0; candidate < GRID_SIZE; candidate += 1) {
    const value = grid[candidate];
    if (value !== 0 && getBox(candidate) === box) values.add(value);
  }
  return values;
}

export function isPeer(first: number, second: number): boolean {
  return (
    first !== second &&
    (getRow(first) === getRow(second) ||
      getColumn(first) === getColumn(second) ||
      getBox(first) === getBox(second))
  );
}

export function canPlaceValue(
  grid: readonly number[],
  index: number,
  value: number,
): boolean {
  if (value < 1 || value > 9 || grid.length !== GRID_SIZE) return false;

  for (let candidate = 0; candidate < GRID_SIZE; candidate += 1) {
    if (candidate !== index && isPeer(index, candidate) && grid[candidate] === value) {
      return false;
    }
  }
  return true;
}

export function getCandidates(grid: readonly number[], index: number): number[] {
  if (grid[index] !== 0) return [];
  const candidates: number[] = [];
  for (let value = 1; value <= 9; value += 1) {
    if (canPlaceValue(grid, index, value)) candidates.push(value);
  }
  return candidates;
}

export function getConflictingCells(grid: readonly number[]): Set<number> {
  const conflicts = new Set<number>();
  if (grid.length !== GRID_SIZE) return conflicts;

  for (let first = 0; first < GRID_SIZE; first += 1) {
    if (grid[first] === 0) continue;
    for (let second = first + 1; second < GRID_SIZE; second += 1) {
      if (grid[first] === grid[second] && isPeer(first, second)) {
        conflicts.add(first);
        conflicts.add(second);
      }
    }
  }
  return conflicts;
}

export function isValidGrid(grid: readonly number[], requireComplete = false): boolean {
  if (
    grid.length !== GRID_SIZE ||
    grid.some((value) => !Number.isInteger(value) || value < 0 || value > 9)
  ) {
    return false;
  }
  if (requireComplete && grid.some((value) => value === 0)) return false;
  return getConflictingCells(grid).size === 0;
}

export function isCompleted(values: SudokuGrid, solution: SudokuGrid): boolean {
  return (
    values.length === GRID_SIZE &&
    solution.length === GRID_SIZE &&
    values.every((value, index) => value !== 0 && value === solution[index]) &&
    isValidGrid(values, true)
  );
}
