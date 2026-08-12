export type Difficulty = "easy" | "medium" | "hard";

export type GameStatus = "playing" | "paused" | "completed";

export type GameLifecycleStatus = "generating" | GameStatus;

export type ErrorMode = "conflicts" | "instant";

export type ThemePreference = "system" | "light" | "dark";

export type SudokuGrid = number[];

export type PuzzleData = {
  puzzle: SudokuGrid;
  solution: SudokuGrid;
  difficulty: Difficulty;
  puzzleId: string;
  puzzleKey: string;
  seed: string;
  generatorVersion: number;
  clueCount: number;
  searchScore: number;
};

export type GameSnapshot = {
  values: SudokuGrid;
  notes: number[][];
  hintedCells: number[];
  mistakes: number;
  hintsUsed: number;
};

export type GameState = PuzzleData & {
  schemaVersion: number;
  values: SudokuGrid;
  notes: number[][];
  hintedCells: number[];
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
  status: GameStatus;
  selectedCell: number;
  noteMode: boolean;
  undoStack: GameSnapshot[];
  redoStack: GameSnapshot[];
  updatedAt: string;
};

export type AppSettings = {
  sound: boolean;
  highlightMatches: boolean;
  errorMode: ErrorMode;
  autoRemoveNotes: boolean;
  theme: ThemePreference;
  hintsEnabled: boolean;
  hideUsedInBox: boolean;
};

export type CompletedGame = {
  schemaVersion: number;
  puzzleId: string;
  seed: string;
  generatorVersion: number;
  difficulty: Difficulty;
  puzzle: SudokuGrid;
  solution: SudokuGrid;
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
  completedAt: string;
};

export type PuzzleHistoryItem = {
  id: string;
  puzzleKey: string;
  difficulty: Difficulty;
  playedAt: string;
  completed: boolean;
};

export type GenerationRequest = {
  difficulty: Difficulty;
  seed: string;
  excludedPuzzleKeys: string[];
};
