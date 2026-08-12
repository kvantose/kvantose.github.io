import type { AppSettings, GameState } from "./sudoku.types";
import { getUsedValuesInBox } from "../validation/sudoku.validation";

export function isDigitBlockedInSelectedBox(
  game: Pick<GameState, "values" | "selectedCell" | "noteMode">,
  settings: Pick<AppSettings, "hideUsedInBox">,
  value: number,
): boolean {
  if (!settings.hideUsedInBox || game.noteMode) return false;
  return getUsedValuesInBox(game.values, game.selectedCell).has(value);
}
