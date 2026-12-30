import type { SumbreakView } from "./sumbreak/board";
import type { WordleView } from "./wordle/marks";
import type { ZipView } from "./zip/board";

/** Every game, and what its board receives. Adding a game starts with a line here. */
export type GameViews = {
  wordle: WordleView;
  zip: ZipView;
  sumbreak: SumbreakView;
};
export type GameId = keyof GameViews;

export type Leader = { id: number; username: string; avatar: string | null; score: number; seconds: number };

/** The current round of one game, as one member sees it. */
export type GameRound<View> = {
  round: number;
  endsAt: string;
  finished: boolean;
  view: View;
  /** Everyone who completed this round, best first: lowest score, then shortest time from first move to last. */
  leaders: Leader[];
};
export type Games = { [K in GameId]: GameRound<GameViews[K]> };

/**
 * The server side of a game. Rounds, saved progress, timing and the leaderboard are handled
 * for it in server.ts, so a game only describes its own rules.
 */
export type GameRules<View, Secret = unknown, Progress = unknown> = {
  /** A new round, with an empty leaderboard, starts this often. */
  roundHours: number;
  /** Makes the hidden part of a round. `used` holds the recent ones, newest first. */
  newSecret(used: Secret[]): Secret;
  /** Progress before the first move. */
  start: Progress;
  /** What the player may see. Never include the secret before `finished`. */
  view(secret: Secret, progress: Progress, finished: boolean): View;
  /**
   * Plays one move. Throw an HttpError to refuse it. When the game ends, a `score` puts the
   * player on the leaderboard (lower is better), and null means they didn't make it.
   */
  move(secret: Secret, progress: Progress, move: unknown): { progress: Progress; finished: boolean; score: number | null };
};

/** What every game's board component receives. `move` rejects with a readable message if the move is refused. */
export type BoardProps<View> = {
  round: number;
  view: View;
  finished: boolean;
  /** Place on the leaderboard, or 0. */
  place: number;
  move: (move: unknown) => Promise<void>;
};
