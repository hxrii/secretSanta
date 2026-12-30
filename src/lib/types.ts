import type { Games } from "@/games/types";

export type Role = "santa" | "member";

export type SessionUser = { id: number; username: string; role: Role; avatar: string | null };

export type ChatMessage = {
  id: number;
  userId: number | null;
  username: string;
  isSanta: boolean;
  avatar: string | null;
  body: string;
  createdAt: string;
};

/** `startedAt` is null for countdowns set before it was recorded. */
export type Timer = { label: string; startedAt: string | null; endsAt: string };

/** What a member knows about the person they buy for. The name stays hidden until opened. */
export type Giftee = { opened: false } | { opened: true; username: string; avatar: string | null };

type Shared = {
  user: SessionUser;
  timer: Timer | null;
  messages: ChatMessage[];
  /** Whether anyone else is typing. Never says who, since names are private until somebody posts. */
  typing: boolean;
};

export type MemberState = Shared & {
  kind: "member";
  interests: string[];
  colours: string[];
  hasChatted: boolean;
  giftee: Giftee | null;
  games: Games;
};

export type SantaState = Shared & {
  kind: "santa";
  members: { id: number; username: string; lastLogin: string | null }[];
  drawCount: number;
};

export type GameState = MemberState | SantaState;
