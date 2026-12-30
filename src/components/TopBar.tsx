"use client";
import { KeyRound, LogOut } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/client";
import type { SessionUser } from "@/lib/types";
import { Avatar } from "./Avatar";
import { PasswordModal } from "./PasswordModal";
import { Presence } from "./Presence";

export function TopBar({ user, rank, offline }: { user: SessionUser; rank: string; offline: boolean }) {
  const [changing, setChanging] = useState(false);

  async function logout() {
    await api("POST", "auth/logout").catch(() => {});
    window.location.reload();
  }

  return (
    <header className="topbar">
      <h1 className="logo">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 1.500l2.300 7.200 7.200 2.300-7.200 2.300L12 22.500l-2.300-9.200L2.500 11l7.200-2.300Z" />
        </svg>
        Secret Santa
      </h1>
      {offline && <span className="offline" role="status">Reconnecting…</span>}
      <div className="who">
        <Avatar name={user.username} avatar={user.avatar} santa={user.role === "santa"} />
        <div>
          <strong>{user.username}</strong>
          <span className="rank">{rank}</span>
        </div>
      </div>
      <button className="icon-btn" onClick={() => setChanging(true)} aria-label="Change password" title="Change password">
        <KeyRound />
      </button>
      <button className="icon-btn" onClick={logout} aria-label="Log out" title="Log out">
        <LogOut />
      </button>
      <Presence>{changing && <PasswordModal onClose={() => setChanging(false)} />}</Presence>
    </header>
  );
}
