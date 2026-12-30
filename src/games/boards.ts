import { SpellCheck, type LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import type { BoardProps, GameId, GameViews } from "./types";
import { MAX_GUESSES } from "./wordle/marks";
import { WordleBoard } from "./wordle/WordleBoard";

type GameInfo<View> = {
  title: string;
  Icon: LucideIcon;
  /** One line for the card on the home screen, while the round is still open for this player. */
  progress: (view: View) => string;
  /** How a score reads on the leaderboard. */
  score: (score: number) => string;
  Board: ComponentType<BoardProps<View>>;
};

/** The browser side of every game, in the order their cards appear. */
export const GAMES: { [K in GameId]: GameInfo<GameViews[K]> } = {
  wordle: {
    title: "Daily Wordle",
    Icon: SpellCheck,
    progress: ({ rows }) => (rows.length ? `${rows.length} of ${MAX_GUESSES} tries used` : "A new word is ready"),
    score: (n) => (n === 1 ? "1 try" : `${n} tries`),
    Board: WordleBoard,
  },
};
