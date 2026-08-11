import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { CompletionDialog } from "../components/sudoku/CompletionDialog";
import { GameScreen } from "../components/sudoku/GameScreen";
import { StartScreen } from "../components/sudoku/StartScreen";
import { SudokuBoard } from "../components/sudoku/SudokuBoard";
import { createInitialGame, sudokuReducer } from "../features/sudoku/model/sudoku.reducer";
import type { AppSettings, GameState, PuzzleData } from "../features/sudoku/model/sudoku.types";

const SOLUTION = "534678912672195348198342567859761423426853791713924856961537284287419635345286179"
  .split("")
  .map(Number);

const SETTINGS: AppSettings = {
  sound: false,
  highlightMatches: true,
  errorMode: "instant",
  autoRemoveNotes: true,
  theme: "system",
  hintsEnabled: true,
};

function createGame(emptyCells = [0, 1]): GameState {
  const puzzle = [...SOLUTION];
  emptyCells.forEach((index) => (puzzle[index] = 0));
  const data: PuzzleData = {
    puzzle,
    solution: [...SOLUTION],
    difficulty: "easy",
    puzzleId: "component",
    puzzleKey: puzzle.join(""),
    seed: "component",
    generatorVersion: 1,
    clueCount: 81 - emptyCells.length,
    searchScore: 0,
  };
  return createInitialGame(data);
}

function boardProps(game: GameState) {
  return {
    game,
    settings: SETTINGS,
    onSelect: vi.fn(),
    onMoveSelection: vi.fn(),
    onDigit: vi.fn(),
    onDelete: vi.fn(),
    onToggleNotes: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
  };
}

describe("Sudoku components", () => {
  test("renders 81 accessible cells and supports pointer and keyboard selection", () => {
    const game = createGame();
    const props = boardProps(game);
    render(<SudokuBoard {...props} />);
    expect(screen.getAllByRole("gridcell")).toHaveLength(81);

    fireEvent.click(screen.getByRole("gridcell", { name: /Строка 1, столбец 2, пустая/ }));
    expect(props.onSelect).toHaveBeenCalledWith(1);

    fireEvent.keyDown(screen.getByRole("grid"), { key: "ArrowRight" });
    expect(props.onMoveSelection).toHaveBeenCalledWith(1);
    fireEvent.keyDown(screen.getByRole("grid"), { key: "7" });
    expect(props.onDigit).toHaveBeenCalledWith(7);
    fireEvent.keyDown(screen.getByRole("grid"), { key: "Backspace" });
    expect(props.onDelete).toHaveBeenCalled();
  });

  test("announces given/user/error types and renders notes", () => {
    const game = createGame();
    game.values[0] = 9;
    game.notes[1] = [1, 5, 9];
    render(<SudokuBoard {...boardProps(game)} />);
    expect(screen.getByRole("gridcell", { name: /Строка 1, столбец 1, 9, ваша цифра, ошибка/ })).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: /Строка 1, столбец 2, заметки: 1, 5, 9/ })).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: /Строка 1, столбец 3, 4, исходная цифра/ })).toBeInTheDocument();
  });

  test("shows note controls and hides the field while paused", () => {
    const game = createGame();
    const onToggleNotes = vi.fn();
    const { rerender } = render(
      <GameScreen
        game={game}
        settings={SETTINGS}
        onHome={vi.fn()}
        onSettings={vi.fn()}
        onSelect={vi.fn()}
        onDigit={vi.fn()}
        onDelete={vi.fn()}
        onToggleNotes={onToggleNotes}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        onHint={vi.fn()}
        onPause={vi.fn()}
        onResume={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Переключить заметки/ }));
    expect(onToggleNotes).toHaveBeenCalled();

    rerender(
      <GameScreen
        game={{ ...game, status: "paused" }}
        settings={SETTINGS}
        onHome={vi.fn()}
        onSettings={vi.fn()}
        onSelect={vi.fn()}
        onDigit={vi.fn()}
        onDelete={vi.fn()}
        onToggleNotes={onToggleNotes}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        onHint={vi.fn()}
        onPause={vi.fn()}
        onResume={vi.fn()}
      />,
    );
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByText("Небольшая пауза")).toBeInTheDocument();
  });

  test("protects a given in a stateful component and opens completion after the last move", () => {
    function Harness() {
      const [game, setGame] = useState(() => createGame([0]));
      const enter = (value: number) =>
        setGame((current) =>
          sudokuReducer(current, {
            type: "set-value",
            index: current.selectedCell,
            value,
            settings: SETTINGS,
          }),
        );
      return (
        <>
          <SudokuBoard
            {...boardProps(game)}
            game={game}
            onSelect={(index) => setGame((current) => sudokuReducer(current, { type: "select", index }))}
            onDigit={enter}
          />
          {game.status === "completed" && <CompletionDialog game={game} onNewGame={vi.fn()} />}
        </>
      );
    }

    render(<Harness />);
    const grid = screen.getByRole("grid");
    fireEvent.click(screen.getByRole("gridcell", { name: /Строка 1, столбец 2, 3, исходная цифра/ }));
    fireEvent.keyDown(grid, { key: "9" });
    expect(screen.getByRole("gridcell", { name: /Строка 1, столбец 2, 3, исходная цифра/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("gridcell", { name: /Строка 1, столбец 1, пустая ячейка/ }));
    fireEvent.keyDown(grid, { key: "5" });
    expect(screen.getByRole("dialog", { name: "Великолепно!" })).toBeInTheDocument();
  });

  test("offers restoration of an unfinished game", () => {
    const onContinue = vi.fn();
    render(
      <StartScreen
        savedGame={createGame()}
        settings={SETTINGS}
        isGenerating={false}
        error={null}
        storageWarning={null}
        onStart={vi.fn()}
        onContinue={onContinue}
        onSettings={vi.fn()}
        onToggleHints={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Продолжить/ }));
    expect(onContinue).toHaveBeenCalled();
  });
});
