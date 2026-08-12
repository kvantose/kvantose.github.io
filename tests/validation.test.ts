import { describe, expect, test } from "vitest";
import {
  canPlaceValue,
  getBox,
  getColumn,
  getConflictingCells,
  getRow,
  getUsedValuesInBox,
  isCompleted,
  isValidGrid,
} from "../features/sudoku/validation/sudoku.validation";

const SOLUTION = "534678912672195348198342567859761423426853791713924856961537284287419635345286179"
  .split("")
  .map(Number);

describe("Sudoku validation", () => {
  test("maps cells to rows, columns and 3×3 boxes", () => {
    expect(getRow(47)).toBe(5);
    expect(getColumn(47)).toBe(2);
    expect(getBox(47)).toBe(3);
    expect(getBox(80)).toBe(8);
  });

  test("validates moves across row, column and box", () => {
    const grid = Array(81).fill(0);
    grid[0] = 5;
    expect(canPlaceValue(grid, 8, 5)).toBe(false);
    expect(canPlaceValue(grid, 72, 5)).toBe(false);
    expect(canPlaceValue(grid, 20, 5)).toBe(false);
    expect(canPlaceValue(grid, 40, 5)).toBe(true);
  });

  test("collects used digits independently for all nine 3×3 boxes", () => {
    const grid = Array(81).fill(0);
    for (let box = 0; box < 9; box += 1) {
      const boxRow = Math.floor(box / 3) * 3;
      const boxColumn = (box % 3) * 3;
      const firstCell = boxRow * 9 + boxColumn;
      const lastCell = (boxRow + 2) * 9 + boxColumn + 2;
      grid[firstCell] = box + 1;
      expect(getUsedValuesInBox(grid, lastCell)).toEqual(new Set([box + 1]));
    }
  });

  test("identifies every conflicting cell", () => {
    const grid = [...SOLUTION];
    grid[1] = 5;
    const conflicts = getConflictingCells(grid);
    expect(conflicts.has(0)).toBe(true);
    expect(conflicts.has(1)).toBe(true);
    expect(isValidGrid(grid, true)).toBe(false);
  });

  test("requires full equality with the unique solution for completion", () => {
    expect(isCompleted([...SOLUTION], SOLUTION)).toBe(true);
    const incomplete = [...SOLUTION];
    incomplete[0] = 0;
    expect(isCompleted(incomplete, SOLUTION)).toBe(false);
  });
});
