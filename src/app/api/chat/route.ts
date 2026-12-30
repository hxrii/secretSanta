import { query } from "@/lib/db";
import { HttpError, readBody, route } from "@/lib/http";
import { RULES } from "@/lib/rules";
import { requireUser } from "@/lib/session";

export const POST = route(async (req) => {
  const user = await requireUser();
  const { body } = await readBody(req);
  const text = typeof body === "string" ? body.trim() : "";
  if (!text) throw new HttpError(400, "Write something first.");
  if (text.length > RULES.messageMax) throw new HttpError(400, `Keep it under ${RULES.messageMax} characters.`);
  await query("INSERT INTO messages (user_id, username, is_santa, body) VALUES ($1, $2, $3, $4)", [
    user.id,
    user.username,
    user.role === "santa",
    text,
  ]);
  await query("UPDATE users SET typing_at = NULL WHERE id = $1", [user.id]);
});
