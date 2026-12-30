import { query } from "@/lib/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/session";

/** The browser calls this every few seconds while someone is writing a message. */
export const POST = route(async () => {
  const user = await requireUser();
  await query("UPDATE users SET typing_at = now() WHERE id = $1", [user.id]);
});
