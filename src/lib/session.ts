import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { query } from "./db";
import { HttpError } from "./http";
import type { SessionUser } from "./types";

const COOKIE = "santa_session";
const DAYS = 30;

// Only a hash is stored, so a leaked database does not leak usable sessions.
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + DAYS * 86_400_000);
  await query("DELETE FROM sessions WHERE expires_at < now()");
  await query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [
    hash(token),
    userId,
    expires,
  ]);
  await query("UPDATE users SET last_login = now(), failed_logins = 0 WHERE id = $1", [userId]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [hash(token)]);
  jar.delete(COOKIE);
}

/** Signs the user out everywhere except the browser making this request. */
export async function endOtherSessions(userId: number) {
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  await query("DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2", [userId, hash(token)]);
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [user] = await query<SessionUser>(
    `SELECT u.id, u.username, u.role, u.avatar FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hash(token)],
  );
  return user ?? null;
}

export async function requireUser(role?: SessionUser["role"]): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "Please log in again.");
  if (role && user.role !== role) throw new HttpError(403, "You can't do that.");
  return user;
}
