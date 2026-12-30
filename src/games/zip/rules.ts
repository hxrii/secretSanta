import { HttpError } from "@/lib/http";
import type { GameRules } from "../types";
import { isSolved, isValid, type ZipBoard, type ZipView } from "./board";
import { makeZip } from "./make";

/** One line through every square, meeting the numbers in order. Everyone solves it, so only the time counts. */
export const zip: GameRules<ZipView, ZipBoard, number[] | null> = {
  roundHours: 6,
  start: null,
  newSecret: () => makeZip().board,
  view: (board, path) => (path ? { board, path } : { board: null, path: [] }),
  /** The first move is "start". After that, every move is the whole path so far. */
  move(board, path, move) {
    if (!path || move === "start") return { progress: path ?? [board.numbers[0]], finished: false, score: null };
    if (!Array.isArray(move) || move.length > board.size ** 2 || !isValid(board, move)) throw new HttpError(400, "That path isn't allowed.");
    const finished = isSolved(board, move);
    return { progress: move, finished, score: finished ? 0 : null };
  },
};
