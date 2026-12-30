import assert from "node:assert/strict";
import test from "node:test";
import { roundAt, roundEnd } from "../src/games/rounds.ts";
import { canMerge, isSolved as isSummed, replay } from "../src/games/sumbreak/board.ts";
import { makeSumbreak } from "../src/games/sumbreak/make.ts";
import { markGuess } from "../src/games/wordle/marks.ts";
import { ANSWERS, GUESSES } from "../src/games/wordle/words.ts";
import { canStep, isSolved, isValid } from "../src/games/zip/board.ts";
import { makeZip, otherSolution } from "../src/games/zip/make.ts";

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

test("every Zip puzzle has exactly one solution", () => {
  for (let i = 0; i < 60; i++) {
    const { board, path } = makeZip();
    assert.ok(isValid(board, path) && isSolved(board, path));
    assert.equal(otherSolution(board, path), null);
    assert.equal(new Set(board.numbers).size, board.numbers.length);
  }
});

test("a Zip path can't jump, cross itself, pass a wall or skip a number", () => {
  // 0 1 2
  // 3 4 5   with 1, 2 and 3 on squares 0, 4 and 8, and a wall between 0 and 3
  // 6 7 8
  const board = { size: 3, numbers: [0, 4, 8], walls: [[0, 3]] as [number, number][] };
  assert.ok(canStep(board, [0], 1));
  for (const bad of [3, 2, 4, 0, -1, 9, 1.5]) assert.ok(!canStep(board, [0], bad), String(bad));
  assert.ok(!canStep(board, [0, 1, 2], 3), "the end of one row is not beside the start of the next");
  assert.ok(!canStep(board, [0, 1, 2, 5], 8), "3 comes after 2");
  assert.ok(!isSolved(board, [0, 1, 4, 5, 8]), "every square has to be filled");
  assert.ok(!isValid(board, [1, 0]) && !isValid(board, []));
});

test("every Sumbreak board can be solved, but rarely by luck", () => {
  for (let i = 0; i < 40; i++) {
    const { tiles, solution, luck } = makeSumbreak();
    assert.ok(isSummed(replay(tiles, solution)!));
    assert.ok(luck <= 0.1, `random play wins ${luck * 100}% of the time`);
  }
});

test("only equal neighbours merge in Sumbreak", () => {
  const tiles = [2, 2, 4, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  assert.ok(canMerge(tiles, 0, 1) && !canMerge(tiles, 1, 2) && !canMerge(tiles, 5, 6) && !canMerge(tiles, 0, 0));
  assert.ok(!canMerge(tiles, 3, 4), "the end of one row is not beside the start of the next");
  assert.deepEqual(replay(tiles, [[0, 1], [1, 2]])!.slice(0, 4), [0, 0, 8, 1]);
  assert.equal(replay(tiles, [[1, 2]]), null);
});
