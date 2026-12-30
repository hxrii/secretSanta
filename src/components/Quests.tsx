"use client";
import { useState } from "react";
import type { MemberState } from "@/lib/types";

const RANKS = ["Snowflake", "Snowflake", "Candy Cane", "Secret Santa Elf", "Reindeer", "North Star"];
const BULBS = ["#e0687a", "#ecc06a", "#6cc497", "#7db0dc", "#d59ac2"];

export function questsFor(state: MemberState) {
  const quests = [
    { title: "Join Secret Santa", how: "Create your account and log in.", done: true },
    { title: "Share your interests", how: "Open “Your interests” and tick the things you enjoy.", done: state.interests.length > 0 },
    { title: "Pick a favourite colour", how: "Open “Your colours” and tick at least one.", done: state.colours.length > 0 },
    { title: "Say hello", how: "Send a message in the fireside chat.", done: state.hasChatted },
    { title: "Meet your giftee", how: "Once Santa has drawn names, open your gift.", done: state.giftee?.opened ?? false },
  ];
  const lit = quests.filter((q) => q.done).length;
  return { quests, lit, rank: RANKS[lit] };
}

/** A small hanging string of lights. Hover, focus or tap a bulb for its quest; it lights once done. */
export function Quests({ state }: { state: MemberState }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <ol className="lights" aria-label="Quests" onKeyDown={(e) => e.key === "Escape" && setOpen(null)}>
      {questsFor(state).quests.map((q, i) => (
        <li
          key={q.title}
          data-done={q.done}
          style={{ "--bulb": BULBS[i] } as React.CSSProperties}
          onMouseEnter={() => setOpen(i)}
          onMouseLeave={() => setOpen(null)}
        >
          <button
            aria-label={`${q.title}: ${q.done ? "done" : "to do"}`}
            aria-describedby={open === i ? `quest-${i}` : undefined}
            onFocus={() => setOpen(i)}
            onBlur={() => setOpen(null)}
            onClick={() => setOpen(i)}
          >
            <svg viewBox="0 0 20 32" aria-hidden="true">
              <rect x="7" y="1" width="6" height="6" rx="1.500" fill="#c9ad74" />
              <path className="bulb" d="M10 7c5 4 6.500 8 5.500 13-1 5-3.500 8-5.500 10-2-2-4.500-5-5.500-10C3.500 15 5 11 10 7Z" />
            </svg>
          </button>
          {open === i && (
            <div className="hint" role="tooltip" id={`quest-${i}`}>
              <strong>{q.title}</strong>
              <span>{q.done ? "Done. This light is yours." : q.how}</span>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
