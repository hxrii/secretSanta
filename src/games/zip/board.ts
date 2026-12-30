/** The parts of Zip that the board, the rules and the tests share. Squares are counted row by row from the top left. */
export type ZipBoard = {
  size: number;
  /** Squares holding 1, 2, 3 and so on. The path starts on the first and ends on the last. */
  numbers: number[];
  /** Pairs of neighbouring squares with a wall between them. */
  walls: [number, number][];
};

export type ZipView = {
  /** Null until the player presses Start, so nobody can study the puzzle before the clock runs. */
  board: ZipBoard | null;
  path: number[];
};

export const isWall = (board: ZipBoard, a: number, b: number) =>
  board.walls.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export function isNeighbour(size: number, a: number, b: number) {
  const across = Math.abs((a % size) - (b % size));
  const down = Math.abs(Math.floor(a / size) - Math.floor(b / size));
  return across + down === 1;
}

/** Whether the path may go on to `next`: a free square beside it, no wall between, and numbers in order. */
export function canStep(board: ZipBoard, path: number[], next: number) {
  const last = path[path.length - 1];
  if (!Number.isInteger(next) || next < 0 || next >= board.size ** 2) return false;
  if (path.includes(next) || !isNeighbour(board.size, last, next) || isWall(board, last, next)) return false;
  const number = board.numbers.indexOf(next);
  return number < 0 || number === board.numbers.filter((square) => path.includes(square)).length;
}

export const isValid = (board: ZipBoard, path: number[]) =>
  path[0] === board.numbers[0] && path.every((square, i) => i === 0 || canStep(board, path.slice(0, i), square));

export const isSolved = (board: ZipBoard, path: number[]) =>
  path.length === board.size ** 2 && path[path.length - 1] === board.numbers[board.numbers.length - 1];
