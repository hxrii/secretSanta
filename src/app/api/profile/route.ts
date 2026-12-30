import { query } from "@/lib/db";
import { HttpError, readBody, route } from "@/lib/http";
import { COLOURS, INTERESTS, type Option } from "@/lib/options";
import { requireUser } from "@/lib/session";

function pick(value: unknown, options: Option[]): string[] {
  if (!Array.isArray(value)) throw new HttpError(400, "Pick from the list.");
  return options.filter((o) => value.includes(o.id)).map((o) => o.id);
}

export const PUT = route(async (req) => {
  const user = await requireUser("member");
  const body = await readBody(req);
  await query("UPDATE users SET interests = $1, colours = $2 WHERE id = $3", [
    pick(body.interests, INTERESTS),
    pick(body.colours, COLOURS),
    user.id,
  ]);
});
