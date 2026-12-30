import { playMove } from "@/games/server";
import { readBody, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

/** One move in any of the games. */
export const POST = route(async (req, ctx: { params: Promise<{ game: string }> }) => {
  const user = await requireUser("member");
  const { game } = await ctx.params;
  const { round, move } = await readBody(req);
  await playMove(user.id, game, round, move);
});
