import { randomInt } from "node:crypto";
import { isNeighbour, isWall, type ZipBoard } from "./board.ts";

const SIZE = 6;
const MOST_WALLS = 9;
const PATIENCE = 20_000; // squares tried before a puzzle is given up as too open

/** A random path through every square: starts as a snake, then its ends are rewired over and over. */
function randomPath(size: number) {
  let path = Array.from({ length: size ** 2 }, (_, i) => {
    const row = Math.floor(i / size);
    return row * size + (row % 2 ? size - 1 - (i % size) : i % size);
  });
  for (let i = 0; i < size ** 2 * 12; i++) {
    if (randomInt(2)) path.reverse();
    const joins = path.map((_, k) => k).filter((k) => k > 1 && isNeighbour(size, path[0], path[k]));
    if (!joins.length) continue;
    const k = joins[randomInt(joins.length)];
    path = [...path.slice(0, k).reverse(), ...path.slice(k)];
  }
  return path;
}

/** Looks for a solution other than `known`. Null means there is none, undefined that the search took too long. */
export function otherSolution(board: ZipBoard, known: number[]): number[] | null | undefined {
  const { size, numbers } = board;
  const total = size ** 2;
  const end = numbers[numbers.length - 1];
  const near = Array.from({ length: total }, (_, a) =>
    [a - size, a - 1, a + 1, a + size].filter((b) => b >= 0 && b < total && isNeighbour(size, a, b) && !isWall(board, a, b)),
  );
  const numberAt = new Map(numbers.map((square, i) => [square, i]));
  const used = new Array<boolean>(total).fill(false);
  const path = [numbers[0]];
  used[numbers[0]] = true;
  let steps = 0;

  /** Every free square must still be reachable, with a way in and, unless it is the end, a way out. */
  function hopeless(head: number) {
    const seen = new Set([head]);
    const queue = [head];
    while (queue.length) for (const b of near[queue.pop()!]) if (!used[b] && !seen.has(b)) seen.add(b), queue.push(b);
    if (seen.size !== total - path.length + 1) return true;
    for (let a = 0; a < total; a++) {
      if (!used[a] && near[a].filter((b) => !used[b] || b === head).length < (a === end ? 1 : 2)) return true;
    }
    return false;
  }

  function search(next: number): number[] | null | undefined {
    if (++steps > PATIENCE) return undefined;
    if (path.length === total) return path.some((square, i) => square !== known[i]) ? [...path] : null;
    const head = path[path.length - 1];
    if (head === end || hopeless(head)) return null;
    for (const b of near[head]) {
      const number = numberAt.get(b);
      if (used[b] || (number !== undefined && number !== next)) continue;
      used[b] = true;
      path.push(b);
      const found = search(number === undefined ? next : next + 1);
      path.pop();
      used[b] = false;
      if (found !== null) return found;
    }
    return null;
  }
  return search(1);
}

/** A puzzle with exactly one solution. Whenever a second one turns up, a wall goes in its way. */
export function makeZip(): { board: ZipBoard; path: number[] } {
  for (;;) {
    const path = randomPath(SIZE);
    const count = 7 + randomInt(3);
    // Evenly spread along the path, then nudged a little
    const stops = Array.from({ length: count }, (_, i) => {
      const at = (i * (path.length - 1)) / (count - 1);
      return i === 0 || i === count - 1 ? Math.round(at) : Math.round(at) + randomInt(-1, 2);
    });
    const board: ZipBoard = { size: SIZE, numbers: stops.map((i) => path[i]), walls: [] };
    const steps = new Set(path.slice(1).map((b, i) => `${Math.min(path[i], b)}-${Math.max(path[i], b)}`));
    let other = otherSolution(board, path);
    while (other && board.walls.length < MOST_WALLS) {
      const found = other;
      const detours = found.slice(1).map((b, i): [number, number] => [Math.min(found[i], b), Math.max(found[i], b)]).filter(([a, b]) => !steps.has(`${a}-${b}`));
      board.walls.push(detours[randomInt(detours.length)]);
      other = otherSolution(board, path);
    }
    if (other === null) return { board, path };
  }
}
