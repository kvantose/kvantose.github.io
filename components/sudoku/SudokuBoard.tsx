import type { AppSettings, GameState } from "../../features/sudoku/model/sudoku.types";
import {
  getBox,
  getColumn,
  getConflictingCells,
  getRow,
} from "../../features/sudoku/validation/sudoku.validation";
import { RU } from "../../shared/i18n/ru";
import styles from "./Sudoku.module.css";

function classNames(...values: Array<string | false | undefined>): string {
  return values.filter(Boolean).join(" ");
}

function cellLabel(game: GameState, index: number, isError: boolean): string {
  const value = game.values[index];
  const position = RU.board.rowColumn(getRow(index) + 1, getColumn(index) + 1);
  if (value) {
    const type = game.puzzle[index]
      ? RU.board.given
      : game.hintedCells.includes(index)
        ? RU.board.hinted
        : RU.board.user;
    return `${position}, ${value}, ${type}${isError ? `, ${RU.board.error}` : ""}`;
  }
  const notes = game.notes[index];
  return notes.length
    ? `${position}, ${RU.board.notes}: ${notes.join(", ")}`
    : `${position}, ${RU.board.empty}`;
}

type Props = {
  game: GameState;
  settings: AppSettings;
  onSelect: (index: number) => void;
  onMoveSelection: (index: number) => void;
  onDigit: (value: number) => void;
  onDelete: () => void;
  onToggleNotes: () => void;
  onUndo: () => void;
  onRedo: () => void;
};

export function SudokuBoard({
  game,
  settings,
  onSelect,
  onMoveSelection,
  onDigit,
  onDelete,
  onToggleNotes,
  onUndo,
  onRedo,
}: Props) {
  const selectedValue = game.values[game.selectedCell];
  const conflicts = getConflictingCells(game.values);
  const errorCells = new Set<number>();
  game.values.forEach((value, index) => {
    const isError =
      value !== 0 &&
      (settings.errorMode === "instant" ? value !== game.solution[index] : conflicts.has(index));
    if (isError) errorCells.add(index);
  });

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    const key = event.key.toLowerCase();
    if (/^[1-9]$/.test(key)) {
      event.preventDefault();
      onDigit(Number(key));
      return;
    }
    if (key === "backspace" || key === "delete") {
      event.preventDefault();
      onDelete();
      return;
    }
    if (key === "n") {
      event.preventDefault();
      onToggleNotes();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && key === "z") {
      event.preventDefault();
      if (event.shiftKey) onRedo();
      else onUndo();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && key === "y") {
      event.preventDefault();
      onRedo();
      return;
    }

    const row = getRow(game.selectedCell);
    const column = getColumn(game.selectedCell);
    let next = game.selectedCell;
    if (key === "arrowleft") next = row * 9 + ((column + 8) % 9);
    else if (key === "arrowright") next = row * 9 + ((column + 1) % 9);
    else if (key === "arrowup") next = ((row + 8) % 9) * 9 + column;
    else if (key === "arrowdown") next = ((row + 1) % 9) * 9 + column;
    else return;

    event.preventDefault();
    onMoveSelection(next);
  }

  return (
    <div
      className={styles.board}
      role="grid"
      aria-label={RU.board.label}
      onKeyDown={handleKeyDown}
    >
      {Array.from({ length: 9 }, (_, row) => (
        <div className={styles.boardRow} role="row" key={row}>
          {Array.from({ length: 9 }, (_, column) => {
            const index = row * 9 + column;
            const value = game.values[index];
            const given = game.puzzle[index] !== 0;
            const selected = game.selectedCell === index;
            const related =
              getRow(game.selectedCell) === row ||
              getColumn(game.selectedCell) === column ||
              getBox(game.selectedCell) === getBox(index);
            const matching =
              settings.highlightMatches && selectedValue !== 0 && value === selectedValue;
            const error = errorCells.has(index);
            const hinted = game.hintedCells.includes(index);

            return (
              <button
                key={index}
                type="button"
                role="gridcell"
                aria-rowindex={row + 1}
                aria-colindex={column + 1}
                aria-selected={selected}
                aria-label={cellLabel(game, index, error)}
                data-cell={index}
                tabIndex={selected ? 0 : -1}
                className={classNames(
                  styles.cell,
                  column === 2 || column === 5 ? styles.blockRight : undefined,
                  row === 2 || row === 5 ? styles.blockBottom : undefined,
                  related && styles.relatedCell,
                  matching && styles.matchingCell,
                  selected && styles.selectedCell,
                  given && styles.givenCell,
                  !given && value !== 0 && styles.userCell,
                  hinted && styles.hintedCell,
                  error && styles.errorCell,
                )}
                onClick={() => onSelect(index)}
              >
                {value !== 0 ? (
                  <span className={styles.cellValue}>{value}</span>
                ) : (
                  <span className={styles.notesGrid} aria-hidden="true">
                    {Array.from({ length: 9 }, (_, noteIndex) => {
                      const note = noteIndex + 1;
                      return <i key={note}>{game.notes[index].includes(note) ? note : ""}</i>;
                    })}
                  </span>
                )}
                {hinted && <span className={styles.hintMark} aria-hidden="true">✦</span>}
                {error && <span className={styles.errorMark} aria-hidden="true">!</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
