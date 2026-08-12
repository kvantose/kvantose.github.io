import { describe, expect, test } from "vitest";
import { isDigitBlockedInSelectedBox } from "../features/sudoku/model/sudoku.selectors";

describe("selected block digit filter", () => {
  test("uses filled values, ignores notes mode, and respects the setting", () => {
    const values = Array(81).fill(0);
    values[0] = 7;
    const game = { values, selectedCell: 20, noteMode: false };

    expect(isDigitBlockedInSelectedBox(game, { hideUsedInBox: true }, 7)).toBe(true);
    expect(isDigitBlockedInSelectedBox({ ...game, noteMode: true }, { hideUsedInBox: true }, 7)).toBe(false);
    expect(isDigitBlockedInSelectedBox(game, { hideUsedInBox: false }, 7)).toBe(false);
    expect(isDigitBlockedInSelectedBox(game, { hideUsedInBox: true }, 4)).toBe(false);
  });

  test("recalculates when the selection or values change", () => {
    const values = Array(81).fill(0);
    values[0] = 5;
    expect(isDigitBlockedInSelectedBox({ values, selectedCell: 8, noteMode: false }, { hideUsedInBox: true }, 5)).toBe(false);
    expect(isDigitBlockedInSelectedBox({ values, selectedCell: 10, noteMode: false }, { hideUsedInBox: true }, 5)).toBe(true);
    values[0] = 0;
    expect(isDigitBlockedInSelectedBox({ values, selectedCell: 10, noteMode: false }, { hideUsedInBox: true }, 5)).toBe(false);
  });
});
