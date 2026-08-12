import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { CompletionDialog } from "../components/sudoku/CompletionDialog";
import { CompletedGameCard, CompletedGameScreen, HistoryScreen } from "../components/sudoku/CompletedHistory";
import { ConfirmationDialog } from "../components/sudoku/ConfirmationDialog";
import { GameScreen } from "../components/sudoku/GameScreen";
import { SettingsDialog } from "../components/sudoku/SettingsDialog";
import { StartScreen } from "../components/sudoku/StartScreen";
import { SudokuBoard } from "../components/sudoku/SudokuBoard";
import { createInitialGame, sudokuReducer } from "../features/sudoku/model/sudoku.reducer";
import type { AppSettings, CompletedGame, GameState, PuzzleData } from "../features/sudoku/model/sudoku.types";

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
  hideUsedInBox: true,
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

function createCompletedGame(id = "completed-123456"): CompletedGame {
  const game = createGame([0, 1, 10]);
  return {
    schemaVersion: 1,
    puzzleId: id,
    seed: game.seed,
    generatorVersion: game.generatorVersion,
    difficulty: game.difficulty,
    puzzle: [...game.puzzle],
    solution: [...game.solution],
    elapsedSeconds: 187,
    mistakes: 2,
    hintsUsed: 1,
    completedAt: "2026-08-12T10:00:00.000Z",
  };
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
    expect(screen.getByText("Игра на паузе")).toBeInTheDocument();
  });

  test("disables a digit used in the selected block but keeps it available for notes", () => {
    const game = createGame([0, 1]);
    const commonProps = {
      settings: SETTINGS,
      onHome: vi.fn(),
      onSettings: vi.fn(),
      onSelect: vi.fn(),
      onDigit: vi.fn(),
      onDelete: vi.fn(),
      onToggleNotes: vi.fn(),
      onUndo: vi.fn(),
      onRedo: vi.fn(),
      onHint: vi.fn(),
      onPause: vi.fn(),
      onResume: vi.fn(),
    };
    const { rerender } = render(<GameScreen {...commonProps} game={game} />);
    expect(screen.getByRole("button", { name: /Цифра 4 уже есть в выбранном блоке/ })).toBeDisabled();

    rerender(<GameScreen {...commonProps} game={{ ...game, noteMode: true }} />);
    expect(screen.getByRole("button", { name: /Ввести 4/ })).toBeEnabled();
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
    fireEvent.click(screen.getByRole("gridcell", { name: /Строка 1, столбец 1, пустая клетка/ }));
    fireEvent.keyDown(grid, { key: "5" });
    expect(screen.getByRole("dialog", { name: "Судоку решено" })).toBeInTheDocument();
  });

  test("offers restoration of an unfinished game", () => {
    const onContinue = vi.fn();
    render(
      <StartScreen
        savedGame={createGame()}
        completedGames={[]}
        settings={SETTINGS}
        isGenerating={false}
        error={null}
        storageWarning={null}
        lead={<><h1 id="welcome-title">Судоку</h1><p>Вступление</p></>}
        seoDetails={null}
        onStart={vi.fn()}
        onContinue={onContinue}
        onSettings={vi.fn()}
        onToggleHints={vi.fn()}
        onViewHistory={vi.fn()}
        onOpenCompleted={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Продолжить/ }));
    expect(onContinue).toHaveBeenCalled();
    const telegram = screen.getByRole("link", { name: "Открыть судоку в Telegram" });
    expect(telegram).toHaveAttribute("href", "https://t.me/suudoku_bot");
    expect(telegram).toHaveAttribute("target", "_blank");
    expect(telegram).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("opens completed games from history and renders a read-only solved board", () => {
    const completed = createCompletedGame();
    const onOpen = vi.fn();
    const { rerender } = render(<CompletedGameCard game={completed} onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: /Открыть решённую головоломку/ }));
    expect(onOpen).toHaveBeenCalledWith(completed);

    rerender(<HistoryScreen games={[completed]} onBack={vi.fn()} onOpen={onOpen} />);
    expect(screen.getByRole("heading", { level: 1, name: "Все решённые судоку" })).toBeInTheDocument();

    rerender(<CompletedGameScreen game={completed} onBack={vi.fn()} onPlaySimilar={vi.fn()} />);
    expect(screen.getAllByRole("gridcell")).toHaveLength(81);
    expect(screen.getByRole("grid", { name: /Режим просмотра/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Сыграть похожую" })).toBeInTheDocument();
  });

  test("asks for confirmation before discarding progress", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmationDialog onConfirm={onConfirm} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "Начать новую игру" }));
    expect(onConfirm).toHaveBeenCalled();
  });

  test("changes the selected-block digit setting", () => {
    const onChange = vi.fn();
    render(<SettingsDialog settings={SETTINGS} onChange={onChange} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("checkbox", { name: /Скрывать использованные цифры в блоке 3×3/ }));
    expect(onChange).toHaveBeenCalledWith({ ...SETTINGS, hideUsedInBox: false });
  });
});
