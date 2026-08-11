import type {
  AppSettings,
  GameSnapshot,
  GameState,
  PuzzleData,
} from "./sudoku.types";
import { isCompleted, isPeer } from "../validation/sudoku.validation";

export const GAME_SCHEMA_VERSION = 2;
const HISTORY_LIMIT = 100;

export type GameAction =
  | { type: "select"; index: number }
  | { type: "toggle-note-mode" }
  | { type: "set-value"; index: number; value: number; settings: AppSettings }
  | { type: "toggle-note"; index: number; value: number }
  | { type: "delete"; index: number }
  | { type: "hint"; index: number; autoRemoveNotes: boolean }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "tick" }
  | { type: "pause" }
  | { type: "resume" };

function cloneNotes(notes: readonly number[][]): number[][] {
  return notes.map((cellNotes) => [...cellNotes]);
}

function snapshot(state: GameState): GameSnapshot {
  return {
    values: [...state.values],
    notes: cloneNotes(state.notes),
    hintedCells: [...state.hintedCells],
    mistakes: state.mistakes,
    hintsUsed: state.hintsUsed,
  };
}

function restore(state: GameState, saved: GameSnapshot): GameState {
  return {
    ...state,
    values: [...saved.values],
    notes: cloneNotes(saved.notes),
    hintedCells: [...saved.hintedCells],
    mistakes: saved.mistakes,
    hintsUsed: saved.hintsUsed,
    status: "playing",
    updatedAt: new Date().toISOString(),
  };
}

function withHistory(state: GameState, next: GameState): GameState {
  const undoStack = [...state.undoStack, snapshot(state)].slice(-HISTORY_LIMIT);
  return {
    ...next,
    undoStack,
    redoStack: [],
    updatedAt: new Date().toISOString(),
  };
}

function removePeerNotes(notes: number[][], index: number, value: number): number[][] {
  return notes.map((cellNotes, candidate) =>
    isPeer(index, candidate) ? cellNotes.filter((note) => note !== value) : cellNotes,
  );
}

function finishIfNeeded(state: GameState): GameState {
  return isCompleted(state.values, state.solution) ? { ...state, status: "completed" } : state;
}

export function createInitialGame(puzzle: PuzzleData): GameState {
  const selectedCell = Math.max(0, puzzle.puzzle.findIndex((value) => value === 0));
  return {
    ...puzzle,
    schemaVersion: GAME_SCHEMA_VERSION,
    values: [...puzzle.puzzle],
    notes: Array.from({ length: 81 }, () => []),
    hintedCells: [],
    elapsedSeconds: 0,
    mistakes: 0,
    hintsUsed: 0,
    status: "playing",
    selectedCell,
    noteMode: false,
    undoStack: [],
    redoStack: [],
    updatedAt: new Date().toISOString(),
  };
}

export function sudokuReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "select":
      return action.index >= 0 && action.index < 81
        ? { ...state, selectedCell: action.index }
        : state;

    case "toggle-note-mode":
      return { ...state, noteMode: !state.noteMode };

    case "set-value": {
      if (
        state.status !== "playing" ||
        action.value < 1 ||
        action.value > 9 ||
        state.puzzle[action.index] !== 0 ||
        state.values[action.index] === action.value
      ) {
        return state;
      }
      const values = [...state.values];
      values[action.index] = action.value;
      let notes = cloneNotes(state.notes);
      notes[action.index] = [];
      if (action.settings.autoRemoveNotes) {
        notes = removePeerNotes(notes, action.index, action.value);
      }
      const next = finishIfNeeded({
        ...state,
        values,
        notes,
        mistakes:
          state.mistakes + (action.value !== state.solution[action.index] ? 1 : 0),
      });
      return withHistory(state, next);
    }

    case "toggle-note": {
      if (
        state.status !== "playing" ||
        action.value < 1 ||
        action.value > 9 ||
        state.puzzle[action.index] !== 0 ||
        state.values[action.index] !== 0
      ) {
        return state;
      }
      const notes = cloneNotes(state.notes);
      notes[action.index] = notes[action.index].includes(action.value)
        ? notes[action.index].filter((value) => value !== action.value)
        : [...notes[action.index], action.value].sort((first, second) => first - second);
      return withHistory(state, { ...state, notes });
    }

    case "delete": {
      if (state.status !== "playing" || state.puzzle[action.index] !== 0) return state;
      if (state.values[action.index] === 0 && state.notes[action.index].length === 0) return state;
      const values = [...state.values];
      const notes = cloneNotes(state.notes);
      values[action.index] = 0;
      notes[action.index] = [];
      return withHistory(state, { ...state, values, notes });
    }

    case "hint": {
      if (
        state.status !== "playing" ||
        state.puzzle[action.index] !== 0 ||
        state.values[action.index] === state.solution[action.index]
      ) {
        return state;
      }
      const value = state.solution[action.index];
      const values = [...state.values];
      values[action.index] = value;
      let notes = cloneNotes(state.notes);
      notes[action.index] = [];
      if (action.autoRemoveNotes) notes = removePeerNotes(notes, action.index, value);
      const next = finishIfNeeded({
        ...state,
        values,
        notes,
        hintedCells: [...new Set([...state.hintedCells, action.index])],
        hintsUsed: state.hintsUsed + 1,
      });
      return withHistory(state, next);
    }

    case "undo": {
      const previous = state.undoStack.at(-1);
      if (!previous || state.status === "paused") return state;
      const restored = restore(state, previous);
      return {
        ...restored,
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [...state.redoStack, snapshot(state)].slice(-HISTORY_LIMIT),
      };
    }

    case "redo": {
      const next = state.redoStack.at(-1);
      if (!next || state.status === "paused") return state;
      const restored = finishIfNeeded(restore(state, next));
      return {
        ...restored,
        undoStack: [...state.undoStack, snapshot(state)].slice(-HISTORY_LIMIT),
        redoStack: state.redoStack.slice(0, -1),
      };
    }

    case "tick":
      return state.status === "playing"
        ? { ...state, elapsedSeconds: state.elapsedSeconds + 1 }
        : state;

    case "pause":
      return state.status === "playing"
        ? { ...state, status: "paused", updatedAt: new Date().toISOString() }
        : state;

    case "resume":
      return state.status === "paused"
        ? { ...state, status: "playing", updatedAt: new Date().toISOString() }
        : state;

    default:
      return state;
  }
}

