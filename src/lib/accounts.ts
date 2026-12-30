import { getDb, query } from "./db";
import { HttpError } from "./http";
import { hashPassword, verifyPassword } from "./password";
import { RULES } from "./rules";

const MAX_FAILS = 8;

function checkUsername(value: unknown): string {
  const name = typeof value === "string" ? value.trim() : "";
  if (name.length < RULES.usernameMin || name.length > RULES.usernameMax) {
    throw new HttpError(400, `Usernames are ${RULES.usernameMin} to ${RULES.usernameMax} characters long.`);
  }
  if (!new RegExp(`^${RULES.usernamePattern}$`).test(name)) {
    throw new HttpError(400, "Usernames can use letters, numbers, dots, dashes and underscores.");
  }
  if (name.toLowerCase().replace(/[^a-z]/g, "") === "santa") {
    throw new HttpError(400, "There is only one Santa. Pick another name.");
  }
  return name;
}

function checkPassword(value: unknown): string {
  if (typeof value !== "string" || value.length < RULES.passwordMin || value.length > RULES.passwordMax) {
    throw new HttpError(400, `Passwords need at least ${RULES.passwordMin} characters.`);
  }
  return value;
}

/** Used by both sign up and Santa's "add a member" form. */
export async function createMember(username: unknown, password: unknown): Promise<number> {
  const name = checkUsername(username);
  const passwordHash = await hashPassword(checkPassword(password));
  const [row] = await query<{ id: number }>(
    `INSERT INTO users (username, password_hash) VALUES ($1, $2)
     ON CONFLICT DO NOTHING RETURNING id`,
    [name, passwordHash],
  );
  if (!row) throw new HttpError(409, "That username is taken.");
  return row.id;
}

export async function checkLogin(username: unknown, password: unknown): Promise<number> {
  if (typeof username !== "string" || typeof password !== "string" || password.length > RULES.passwordMax) {
    throw new HttpError(400, "Enter your username and password.");
  }
  const [user] = await query<{ id: number; password_hash: string; locked: boolean }>(
    `SELECT id, password_hash,
            failed_logins >= ${MAX_FAILS} AND last_failed_at > now() - interval '1 minute' AS locked
     FROM users WHERE lower(username) = lower($1)`,
    [username.trim()],
  );
  if (user?.locked) throw new HttpError(429, "Too many wrong tries. Wait a minute, then try again.");
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    if (user) {
      await query("UPDATE users SET failed_logins = failed_logins + 1, last_failed_at = now() WHERE id = $1", [
        user.id,
      ]);
    }
    throw new HttpError(401, "That username and password don't match.");
  }
  return user.id;
}

export async function changePassword(userId: number, current: unknown, next: unknown) {
  const [user] = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [userId]);
  if (typeof current !== "string" || !user || !(await verifyPassword(current, user.password_hash))) {
    throw new HttpError(400, "Your current password isn't right.");
  }
  await query("UPDATE users SET password_hash = $1 WHERE id = $2", [
    await hashPassword(checkPassword(next)),
    userId,
  ]);
}

/**
 * Deletes a member. If they were in the draw, whoever was buying for them takes over
 * their giftee, so the circle stays closed and nobody ends up without a gift.
 */
export async function deleteMember(id: number) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(7002)");
    const { rows } = await tx.query<{ giver_id: number; receiver_id: number }>(
      "SELECT giver_id, receiver_id FROM assignments WHERE giver_id = $1 OR receiver_id = $1",
      [id],
    );
    const deleted = await tx.query("DELETE FROM users WHERE id = $1 AND role = 'member' RETURNING id", [id]);
    if (deleted.rows.length === 0) throw new HttpError(404, "That member is already gone.");

    const giver = rows.find((r) => r.receiver_id === id)?.giver_id;
    const receiver = rows.find((r) => r.giver_id === id)?.receiver_id;
    if (giver && receiver && giver !== receiver) {
      await tx.query("INSERT INTO assignments (giver_id, receiver_id) VALUES ($1, $2)", [giver, receiver]);
    }
  });
}
