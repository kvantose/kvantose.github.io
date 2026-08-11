/// <reference lib="webworker" />

import { createPuzzle } from "../generator/createPuzzle";
import type { GenerationRequest, PuzzleData } from "../model/sudoku.types";

declare const self: DedicatedWorkerGlobalScope;

type WorkerResponse =
  | { ok: true; puzzle: PuzzleData }
  | { ok: false; error: string };

self.onmessage = (event: MessageEvent<GenerationRequest>) => {
  const { difficulty, seed, excludedPuzzleKeys } = event.data;
  const excluded = new Set(excludedPuzzleKeys);
  let lastValid: PuzzleData | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      const candidateSeed = attempt === 0 ? seed : `${seed}-retry-${attempt}`;
      const puzzle = createPuzzle(difficulty, candidateSeed);
      lastValid = puzzle;
      if (!excluded.has(puzzle.puzzleKey)) {
        self.postMessage({ ok: true, puzzle } satisfies WorkerResponse);
        return;
      }
    } catch (error) {
      lastError = error;
    }
  }

  if (lastValid) {
    self.postMessage({ ok: true, puzzle: lastValid } satisfies WorkerResponse);
    return;
  }

  self.postMessage({
    ok: false,
    error: lastError instanceof Error ? lastError.message : "Не удалось создать головоломку.",
  } satisfies WorkerResponse);
};

export {};

