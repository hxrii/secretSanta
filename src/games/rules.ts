import type { GameId, GameRules, GameViews } from "./types";
import { wordle } from "./wordle/rules";

/** Server only. Each game keeps its own kinds of secret and progress, which only its own rules look at. */
export const RULES: { [K in GameId]: GameRules<GameViews[K], any, any> } = { wordle };
export const GAME_IDS = Object.keys(RULES) as GameId[];
