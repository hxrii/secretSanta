import { deleteMember } from "@/lib/accounts";
import { HttpError, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const DELETE = route(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireUser("santa");
  const { id } = await ctx.params;
  if (!/^\d{1,9}$/.test(id)) throw new HttpError(404, "That member is already gone.");
  await deleteMember(Number(id));
});
