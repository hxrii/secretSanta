"use client";
import { House, MessageCircle } from "lucide-react";
import { useState } from "react";
import type { ChatMessage } from "@/lib/types";

export type Tab = "home" | "chat";

/** Which half of the page a narrow screen shows, and whether the hidden chat has something new. */
export function useTabs(messages: ChatMessage[], userId: number) {
  const [tab, setTab] = useState<Tab>("home");
  const lastId = messages.at(-1)?.id ?? 0;
  const [seen, setSeen] = useState(lastId);
  if (tab === "chat" && seen !== lastId) setSeen(lastId);
  const unread = messages.some((m) => m.id > seen && m.userId !== userId);
  return { tab, setTab, unread };
}

/** Only shown on narrow screens. On wide ones both halves are side by side. */
export function TabBar({ tab, setTab, unread }: ReturnType<typeof useTabs>) {
  return (
    <nav className="tab-bar" aria-label="Sections">
      <button aria-current={tab === "home" ? "page" : undefined} onClick={() => setTab("home")}>
        <House aria-hidden="true" /> Home
      </button>
      <button aria-current={tab === "chat" ? "page" : undefined} onClick={() => setTab("chat")}>
        <MessageCircle aria-hidden="true" /> Chat
        {unread && <i><span className="sr-only">, new messages</span></i>}
      </button>
    </nav>
  );
}
