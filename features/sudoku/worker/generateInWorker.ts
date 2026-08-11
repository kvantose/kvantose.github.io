import type { GenerationRequest, PuzzleData } from "../model/sudoku.types";
import { createPuzzle } from "../generator/createPuzzle";

type WorkerResponse =
  | { ok: true; puzzle: PuzzleData }
  | { ok: false; error: string };

function runWorker(request: GenerationRequest): Promise<PuzzleData> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./sudoku.worker.ts", import.meta.url), {
      type: "module",
      name: "sudoku-generator",
    });
    const timeout = window.setTimeout(() => {
      worker.terminate();
      reject(new Error("Генерация заняла слишком много времени."));
    }, 1500);

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      window.clearTimeout(timeout);
      worker.terminate();
      if (event.data.ok) resolve(event.data.puzzle);
      else reject(new Error(event.data.error));
    };
    worker.onerror = () => {
      window.clearTimeout(timeout);
      worker.terminate();
      reject(new Error("Фоновый генератор был остановлен."));
    };
    worker.postMessage(request);
  });
}

export async function generateInWorker(request: GenerationRequest): Promise<PuzzleData> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await runWorker({
        ...request,
        seed: attempt === 0 ? request.seed : `${request.seed}-worker-retry`,
      });
    } catch (error) {
      lastError = error;
    }
  }

  // The worker chunk may be unavailable after the device goes offline. The
  // generator is also bundled as a deterministic fallback; typical runtime is
  // well under the 100 ms threshold, and yielding first keeps the click frame responsive.
  await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  const excluded = new Set(request.excludedPuzzleKeys);
  let lastValid: PuzzleData | null = null;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      const puzzle = createPuzzle(
        request.difficulty,
        attempt === 0 ? request.seed : `${request.seed}-offline-${attempt}`,
      );
      lastValid = puzzle;
      if (!excluded.has(puzzle.puzzleKey)) return puzzle;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastValid) return lastValid;
  throw lastError instanceof Error ? lastError : new Error("Не удалось запустить генератор.");
}
