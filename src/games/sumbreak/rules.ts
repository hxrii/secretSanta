import { HttpError } from "@/lib/http";
import type { GameRules } from "../types";
import { isSolved, replay, SIZE, type Merge, type SumbreakView, type Tiles } from "./board";
import { makeSumbreak } from "./make";

/** Merge equal neighbours until one number is left. Undoing is free, so only the time counts. */
export const sumbreak: GameRules<SumbreakView, { tiles: Tiles }, Merge[] | null> = {
  roundHours: 6,
  start: null,
  newSecret: () => ({ tiles: makeSumbreak().tiles }),
  view: ({ tiles }, merges) => (merges ? { tiles, merges } : { tiles: null, merges: [] }),
  /** The first move is "start". After that, every move is the whole list of merges so far. */
  move({ tiles }, merges, move) {
    if (!merges || move === "start") return { progress: merges ?? [], finished: false, score: null };
    const wellFormed = Array.isArray(move) && move.length < SIZE ** 2 && move.every((m) => Array.isArray(m) && m.length === 2 && m.every(Number.isInteger));
    const now = wellFormed ? replay(tiles, move as Merge[]) : null;
    if (!now) throw new HttpError(400, "Those numbers can't be merged.");
    const finished = isSolved(now);
    return { progress: move as Merge[], finished, score: finished ? 0 : null };
  },
};
