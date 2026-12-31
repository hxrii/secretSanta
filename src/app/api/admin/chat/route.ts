import { query } from "@/lib/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/session";

/** Empties the chat for everyone. Members who had said something keep their "Say hello" light. */
export const DELETE = route(async () => {
  await requireUser("santa");
  await query(
    `WITH gone AS (DELETE FROM messages RETURNING user_id)
     UPDATE users SET has_chatted = true WHERE id IN (SELECT user_id FROM gone)`,
  );
});
