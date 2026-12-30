import assert from "node:assert/strict";
import test from "node:test";
import { roundAt, roundEnd } from "../src/games/rounds.ts";
import { markGuess } from "../src/games/wordle/marks.ts";
import { ANSWERS, GUESSES } from "../src/games/wordle/words.ts";

const marks = (guess: string, answer: string) => markGuess(guess, answer).map((m) => m[0]).join("");

test("letters are marked, and repeated ones only as often as the answer has them", () => {
  assert.equal(marks("candy", "candy"), "ccccc");
  assert.equal(marks("frost", "candy"), "aaaaa");
  assert.equal(marks("stone", "notes"), "ppppp");
  assert.equal(marks("geese", "sleet"), "apcpa");
  assert.equal(marks("eerie", "sleet"), "ppaaa");
  assert.equal(marks("llama", "holly"), "ppaaa");
  assert.equal(marks("jelly", "holly"), "aaccc");
});

test("a round lasts exactly six hours", () => {
  const start = Date.UTC(2026, 11, 25, 6);
  const round = roundAt(start, 6);
  assert.equal(roundAt(start - 1, 6), round - 1);
  assert.equal(roundAt(start + 6 * 3_600_000 - 1, 6), round);
  assert.equal(roundEnd(round, 6).toISOString(), "2026-12-25T12:00:00.000Z");
});

test("every answer is a unique five-letter word that can be guessed", () => {
  assert.equal(new Set(ANSWERS).size, ANSWERS.length);
  assert.ok(ANSWERS.length > 120, "more answers than remembered rounds, so words don't repeat");
  for (const word of ANSWERS) assert.ok(/^[a-z]{5}$/.test(word) && GUESSES.has(word), word);
});
