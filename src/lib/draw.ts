import { drawCircle } from "./cycle";
import { getDb, query } from "./db";
import { HttpError } from "./http";
import { RULES } from "./rules";

/** Draws names among the chosen members, replacing any earlier draw. */
export async function runDraw(value: unknown) {
  const ids = Array.isArray(value) ? [...new Set(value)] : [];
  if (!ids.every((id): id is number => Number.isInteger(id) && id > 0 && id < 2 ** 31)) {
    throw new HttpError(400, "Pick members from the list.");
  }
  if (ids.length < RULES.minDraw) throw new HttpError(400, `Pick at least ${RULES.minDraw} members.`);

  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(7002)");
    const { rows } = await tx.query("SELECT id FROM users WHERE role = 'member' AND id = ANY($1::int[])", [ids]);
    if (rows.length !== ids.length) throw new HttpError(409, "Someone you picked no longer exists. Try again.");

    const pairs = drawCircle(ids);
    await tx.query("DELETE FROM assignments");
    await tx.query(
      `INSERT INTO assignments (giver_id, receiver_id)
       SELECT * FROM unnest($1::int[], $2::int[])`,
      [pairs.map((p) => p.giver), pairs.map((p) => p.receiver)],
    );
  });
}

export async function openGift(userId: number) {
  const rows = await query("UPDATE assignments SET opened = true WHERE giver_id = $1 RETURNING giver_id", [userId]);
  if (rows.length === 0) throw new HttpError(404, "Santa hasn't drawn a name for you yet.");
}

/** The giftee's picks. Only available once the member has opened their gift. */
export async function gifteePicks(userId: number) {
  const [row] = await query<{ interests: string[]; colours: string[] }>(
    `SELECT u.interests, u.colours FROM assignments a JOIN users u ON u.id = a.receiver_id
     WHERE a.giver_id = $1 AND a.opened`,
    [userId],
  );
  if (!row) throw new HttpError(404, "Open your gift first.");
  return row;
}
