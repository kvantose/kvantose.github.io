export function puzzleToKey(puzzle: readonly number[]): string {
  if (puzzle.length !== 81) throw new Error("A puzzle must contain 81 cells.");
  return puzzle.join("");
}

/** FNV-1a is sufficient for local exact-repeat detection; the key is stored too. */
export function hashPuzzleKey(key: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `sdk-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

