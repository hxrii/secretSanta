"use client";
import { Trash2, Users } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/client";
import { RULES } from "@/lib/rules";
import type { SantaState } from "@/lib/types";
import { useMounted } from "@/lib/useMounted";
import { Avatar } from "./Avatar";
import { ConfirmModal } from "./ConfirmModal";
import { Presence } from "./Presence";

type Member = SantaState["members"][number];
type Props = { members: Member[]; drawCount: number; onChange: () => Promise<void> };

/** Santa's list: tick members, then draw names. */
export function MemberList({ members, drawCount, onChange }: Props) {
  const mounted = useMounted();
  const [ticked, setTicked] = useState<number[]>([]);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [drawing, setDrawing] = useState(false);

  const chosen = members.filter((m) => ticked.includes(m.id)).map((m) => m.id);
  const allChosen = members.length > 0 && chosen.length === members.length;
  const enough = chosen.length >= RULES.minDraw;

  const toggle = (id: number) =>
    setTicked(ticked.includes(id) ? ticked.filter((t) => t !== id) : [...ticked, id]);

  async function draw() {
    await api("POST", "admin/draw", { memberIds: chosen });
    setTicked([]);
    await onChange();
  }
  async function remove(member: Member) {
    await api("DELETE", `admin/members/${member.id}`);
    await onChange();
  }

  return (
    <section className="panel">
      <h2>Santa&apos;s list <span className="count">{members.length}</span></h2>
      <p role="status" className="muted">
        {drawCount > 0
          ? `Names are drawn. ${drawCount} members have someone to gift to.`
          : `No names drawn yet. Tick at least ${RULES.minDraw} members to start.`}
      </p>
      {members.length === 0 ? (
        <div className="blank">
          <Users aria-hidden="true" />
          <strong>Nobody has joined yet</strong>
          <span>Add members below, or share the link so they can sign up.</span>
        </div>
      ) : (
        <table className="members">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="Select everyone"
                  checked={allChosen}
                  onChange={() => setTicked(allChosen ? [] : members.map((m) => m.id))}
                />
              </th>
              <th>Username</th>
              <th>Last login</th>
              <th><span className="sr-only">Delete</span></th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} data-on={chosen.includes(m.id)}>
                <td>
                  <input
                    type="checkbox"
                    id={`member-${m.id}`}
                    checked={chosen.includes(m.id)}
                    onChange={() => toggle(m.id)}
                  />
                </td>
                <td>
                  <label htmlFor={`member-${m.id}`}>
                    <Avatar name={m.username} />
                    {m.username}
                  </label>
                </td>
                <td>{!m.lastLogin ? "Never" : mounted && formatDate(m.lastLogin)}</td>
                <td>
                  <button className="icon-btn" onClick={() => setRemoving(m)} aria-label={`Delete ${m.username}`}>
                    <Trash2 />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button className="btn primary large wide" disabled={!enough} onClick={() => setDrawing(true)}>
        {chosen.length ? `Draw names for ${chosen.length}` : "Draw names"}
      </button>

      <Presence>{drawing && (
        <ConfirmModal title="Draw names?" confirmLabel="Draw names" onConfirm={draw} onClose={() => setDrawing(false)}>
          {chosen.length} members will each get someone to gift to.
          {drawCount > 0 && " This replaces the current draw, so everyone gets a new person."}
        </ConfirmModal>
      )}</Presence>
      <Presence>{removing && (
        <ConfirmModal
          title={`Delete ${removing.username}?`}
          confirmLabel="Delete member"
          onConfirm={() => remove(removing)}
          onClose={() => setRemoving(null)}
        >
          Their account is gone for good.
          {drawCount > 0 &&
            " If they are in the current draw, the person buying for them is given a new name. Everyone else keeps theirs."}
        </ConfirmModal>
      )}</Presence>
    </section>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
