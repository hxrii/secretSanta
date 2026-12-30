/** The parts of Wordle that the board, the rules and the tests share. */
export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

export type Mark = "correct" | "present" | "absent";

export type WordleView = {
  rows: { word: string; marks: Mark[] }[];
  /** Null until the player has finished. */
  answer: string | null;
};

/** Marks each letter. A repeated letter is only marked as often as the answer contains it. */
export function markGuess(guess: string, answer: string): Mark[] {
  const spare = [...answer].filter((letter, i) => guess[i] !== letter);
  return [...guess].map((letter, i) => {
    if (answer[i] === letter) return "correct";
    const at = spare.indexOf(letter);
    if (at < 0) return "absent";
    spare.splice(at, 1);
    return "present";
  });
}
