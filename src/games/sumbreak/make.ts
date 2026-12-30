import { randomInt } from "node:crypto";
import { isSolved, merge, neighbours, possible, SIZE, type Merge, type Tiles } from "./board.ts";

const CANDIDATES = 40;
const TRIALS = 60;
/** Tricky, but fair: about this share of careless games should still win. */
const AIM = 0.04;

const pick = <T>(from: T[]) => from[randomInt(from.length)];

/** Plays backwards: starts from one number and splits it in two again and again, so there is always a way to win. */
function unmerge(count: number): { tiles: Tiles; solution: Merge[] } | null {
  let tiles: Tiles = new Array(SIZE ** 2).fill(0);
  tiles[randomInt(SIZE ** 2)] = 2 ** (5 + randomInt(3));
  const solution: Merge[] = [];
  while (solution.length < count - 1) {
    const splits = tiles.flatMap((n, to) => (n > 1 ? neighbours(to).filter((from) => !tiles[from]).map((from): Merge => [from, to]) : []));
    if (!splits.length) return null;
    const [from, to] = pick(splits);
    tiles = tiles.map((n, i) => (i === from || i === to ? tiles[to] / 2 : n));
    solution.unshift([from, to]);
  }
  return { tiles, solution };
}

/** How often merging without thinking happens to win. The lower, the harder the board. */
function luck(tiles: Tiles) {
  let wins = 0;
  for (let i = 0; i < TRIALS; i++) {
    let now = tiles;
    for (let options = possible(now); options.length; options = possible(now)) now = merge(now, pick(options));
    if (isSolved(now)) wins++;
  }
  return wins / TRIALS;
}

/** Out of a handful of boards that can all be solved, the one closest to the difficulty aimed for. */
export function makeSumbreak() {
  let best: { tiles: Tiles; solution: Merge[]; luck: number } | null = null;
  for (let i = 0; i < CANDIDATES || !best; i++) {
    const made = unmerge(11 + randomInt(3));
    if (!made) continue;
    const chance = luck(made.tiles);
    if (!best || Math.abs(chance - AIM) < Math.abs(best.luck - AIM)) best = { ...made, luck: chance };
  }
  return best;
}
