/** The parts of Sumbreak that the board, the rules and the tests share. Squares are counted row by row from the top left. */
export const SIZE = 4;

/** The number on every square. 0 is a dead spot, which stays empty for good. */
export type Tiles = number[];
/** One number dragged onto another. */
export type Merge = [from: number, to: number];

export type SumbreakView = {
  /** Null until the player presses Start, so nobody can study the puzzle before the clock runs. */
  tiles: Tiles | null;
  merges: Merge[];
};

export const neighbours = (a: number) =>
  [a - SIZE, a - 1, a + 1, a + SIZE].filter((b) => b >= 0 && b < SIZE ** 2 && (Math.abs(a - b) === SIZE || Math.floor(a / SIZE) === Math.floor(b / SIZE)));

export const canMerge = (tiles: Tiles, from: number, to: number) => tiles[from] > 0 && tiles[from] === tiles[to] && neighbours(from).includes(to);

/** The sum lands on the second square, and the first becomes a dead spot. */
export const merge = (tiles: Tiles, [from, to]: Merge) => tiles.map((n, i) => (i === from ? 0 : i === to ? n * 2 : n));

/** The board after some merges, or null if one of them isn't allowed. */
export function replay(tiles: Tiles, merges: Merge[]) {
  let now = tiles;
  for (const m of merges) {
    if (!canMerge(now, m[0], m[1])) return null;
    now = merge(now, m);
  }
  return now;
}

export const possible = (tiles: Tiles) =>
  tiles.flatMap((_, from) => neighbours(from).filter((to) => canMerge(tiles, from, to)).map((to): Merge => [from, to]));

export const isSolved = (tiles: Tiles) => tiles.filter(Boolean).length === 1;
