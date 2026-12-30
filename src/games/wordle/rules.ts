import { randomInt } from "node:crypto";
import { HttpError } from "@/lib/http";
import type { GameRules } from "../types";
import { markGuess, MAX_GUESSES, WORD_LENGTH, type WordleView } from "./marks";
import { ANSWERS, GUESSES } from "./words";

/** Six tries at a five-letter word. The score is the number of tries. */
export const wordle: GameRules<WordleView, { word: string }, string[]> = {
  roundHours: 6,
  start: [],
  newSecret(used) {
    const recent = new Set(used.map((s) => s.word));
    const fresh = ANSWERS.filter((word) => !recent.has(word));
    const pool = fresh.length ? fresh : ANSWERS;
    return { word: pool[randomInt(pool.length)] };
  },
  view: ({ word }, guesses, finished) => ({
    rows: guesses.map((guess) => ({ word: guess, marks: markGuess(guess, word) })),
    answer: finished ? word : null,
  }),
  move({ word }, guesses, move) {
    const guess = typeof move === "string" ? move.trim().toLowerCase() : "";
    if (guess.length !== WORD_LENGTH) throw new HttpError(400, `Guess a ${WORD_LENGTH}-letter word.`);
    if (!GUESSES.has(guess)) throw new HttpError(400, "That isn't in the word list.");
    if (guesses.includes(guess)) throw new HttpError(400, "You already tried that word.");
    const progress = [...guesses, guess];
    const solved = guess === word;
    return { progress, finished: solved || progress.length >= MAX_GUESSES, score: solved ? progress.length : null };
  },
};
