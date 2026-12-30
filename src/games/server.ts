/** Runs the rounds of every game: secrets, saved progress, timing and leaderboards. */
import { getDb, query } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { roundAt, roundEnd } from "./rounds";
import { GAME_IDS, RULES } from "./rules";
import type { GameId, Games, Leader } from "./types";

/** Past rounds kept per game, so that new secrets can avoid recent ones. */
const KEEP_ROUNDS = 120;

const currentRound = (game: GameId) => roundAt(Date.now(), RULES[game].roundHours);

/**
 * Secrets are made at random and stored when somebody first looks at a round, so they
 * cannot be worked out from the source code. If two requests race, the first one wins.
 */
async function startRound(game: GameId, round: number) {
  const used = await query<{ secret: unknown }>("SELECT secret FROM game_rounds WHERE game = $1 ORDER BY round DESC", [game]);
  const secret = RULES[game].newSecret(used.map((r) => r.secret));
  await query("INSERT INTO game_rounds (game, round, secret) VALUES ($1, $2, $3::jsonb) ON CONFLICT DO NOTHING", [
    game,
    round,
    JSON.stringify(secret),
  ]);
  await query("DELETE FROM game_rounds WHERE game = $1 AND round < $2", [game, round - KEEP_ROUNDS]);
}

type Play = { game: GameId; secret: unknown; progress: unknown; finished: boolean };

/** Every game's current round for one member. Two queries, however many games there are. */
export async function loadGames(userId: number): Promise<Games> {
  const rounds = GAME_IDS.map(currentRound);
  const findPlays = () =>
    query<Play>(
      `SELECT r.game, r.secret, p.progress, p.finished_at IS NOT NULL AS finished
       FROM unnest($1::text[], $2::int[]) AS now (game, round)
       JOIN game_rounds r ON r.game = now.game AND r.round = now.round
       LEFT JOIN game_plays p ON p.game = r.game AND p.round = r.round AND p.user_id = $3`,
      [GAME_IDS, rounds, userId],
    );
  let plays = await findPlays();
  const missing = GAME_IDS.filter((game) => !plays.some((p) => p.game === game));
  if (missing.length) {
    for (const game of missing) await startRound(game, rounds[GAME_IDS.indexOf(game)]);
    plays = await findPlays();
  }
  const leaders = await query<Leader & { game: GameId }>(
    `SELECT p.game, u.id, u.username, u.avatar, p.score,
            extract(epoch FROM p.finished_at - p.started_at)::int AS seconds
     FROM unnest($1::text[], $2::int[]) AS now (game, round)
     JOIN game_plays p ON p.game = now.game AND p.round = now.round AND p.score IS NOT NULL
     JOIN users u ON u.id = p.user_id
     ORDER BY p.score, p.finished_at - p.started_at, p.finished_at, u.id`,
    [GAME_IDS, rounds],
  );

  return Object.fromEntries(
    plays.map(({ game, secret, progress, finished }) => {
      const rules = RULES[game];
      const round = rounds[GAME_IDS.indexOf(game)];
      return [game, {
        round,
        endsAt: roundEnd(round, rules.roundHours).toISOString(),
        finished,
        view: rules.view(secret, progress ?? rules.start, finished),
        leaders: leaders.filter((l) => l.game === game).map(({ game: _, ...leader }) => leader),
      }];
    }),
  ) as Games;
}

export async function playMove(userId: number, name: string, round: unknown, move: unknown) {
  const game = GAME_IDS.find((id) => id === name);
  if (!game) throw new HttpError(404, "There is no such game.");
  const rules = RULES[game];
  if (round !== currentRound(game)) throw new HttpError(409, "Time's up for that round. A new one is ready.");

  const db = await getDb();
  await db.transaction(async (tx) => {
    const { rows: [current] } = await tx.query<{ secret: unknown }>(
      "SELECT secret FROM game_rounds WHERE game = $1 AND round = $2",
      [game, round],
    );
    if (!current) throw new HttpError(409, "That round hasn't started yet. Try again.");
    // The row is locked until the move is saved, so moves sent at once are played one after the other.
    // A refused move undoes the whole transaction, so the clock only starts with a valid one.
    await tx.query(
      `INSERT INTO game_plays (game, round, user_id, progress) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT DO NOTHING`,
      [game, round, userId, JSON.stringify(rules.start)],
    );
    const { rows: [play] } = await tx.query<{ progress: unknown; finished: boolean }>(
      `SELECT progress, finished_at IS NOT NULL AS finished FROM game_plays
       WHERE game = $1 AND round = $2 AND user_id = $3 FOR UPDATE`,
      [game, round, userId],
    );
    if (play.finished) throw new HttpError(409, "You have already finished this round.");
    const next = rules.move(current.secret, play.progress, move);
    await tx.query(
      `UPDATE game_plays SET progress = $4::jsonb, score = $5::int, finished_at = CASE WHEN $6::boolean THEN now() END
       WHERE game = $1 AND round = $2 AND user_id = $3`,
      [game, round, userId, JSON.stringify(next.progress), next.finished ? next.score : null, next.finished],
    );
  });
}
