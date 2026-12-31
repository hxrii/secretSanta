import { loadGames } from "@/games/server";
import { query } from "./db";
import type { ChatMessage, GameState, MemberState, SantaState, SessionUser, Timer } from "./types";

const CHAT_HISTORY = 60;

/**
 * Everything one screen needs, fetched on load and on every refresh.
 * This is the single place that decides who may see what:
 *  - members never receive the member list, or their giftee's name before opening it
 *  - members see who completed the current game rounds, and an answer only once they have finished
 *  - Santa receives usernames and last logins, and never pairings or interests
 */
export async function loadState(user: SessionUser): Promise<GameState> {
  const [messages, timers, [others]] = await Promise.all([
    query<ChatMessage>(
      `SELECT * FROM (
         SELECT m.id, m.user_id AS "userId", m.username, m.is_santa AS "isSanta", u.avatar,
                m.body, m.created_at AS "createdAt"
         FROM messages m LEFT JOIN users u ON u.id = m.user_id
         ORDER BY m.id DESC LIMIT ${CHAT_HISTORY}
       ) recent ORDER BY id`,
    ),
    query<Timer>(`SELECT label, started_at AS "startedAt", ends_at AS "endsAt" FROM timer`),
    query<{ typing: boolean }>(
      "SELECT EXISTS (SELECT 1 FROM users WHERE id <> $1 AND typing_at > now() - interval '7 seconds') AS typing",
      [user.id],
    ),
  ]);
  const shared = { user, messages, timer: timers[0] ?? null, typing: others.typing };
  const state = user.role === "santa" ? await santaState(shared) : await memberState(shared);
  return JSON.parse(JSON.stringify(state)); // dates become strings, same as over the API
}

type Shared = Pick<GameState, "user" | "messages" | "timer" | "typing">;

async function santaState(shared: Shared): Promise<SantaState> {
  const [members, [draw]] = await Promise.all([
    query<SantaState["members"][number]>(
      `SELECT id, username, last_login AS "lastLogin" FROM users WHERE role = 'member' ORDER BY lower(username)`,
    ),
    query<{ count: number }>("SELECT count(*)::int AS count FROM assignments"),
  ]);
  return { kind: "santa", ...shared, members, drawCount: draw.count };
}

async function memberState(shared: Shared): Promise<MemberState> {
  const id = shared.user.id;
  const [[me], [gift], games] = await Promise.all([
    query<Pick<MemberState, "interests" | "colours" | "hasChatted">>(
      `SELECT interests, colours, has_chatted OR EXISTS (SELECT 1 FROM messages WHERE user_id = $1) AS "hasChatted"
       FROM users WHERE id = $1`,
      [id],
    ),
    query<{ opened: boolean; username: string; avatar: string | null }>(
      `SELECT a.opened, u.username, u.avatar FROM assignments a JOIN users u ON u.id = a.receiver_id
       WHERE a.giver_id = $1`,
      [id],
    ),
    loadGames(id),
  ]);
  const giftee = !gift
    ? null
    : gift.opened
      ? { opened: true as const, username: gift.username, avatar: gift.avatar }
      : { opened: false as const };
  return { kind: "member", ...shared, ...me, giftee, games };
}
