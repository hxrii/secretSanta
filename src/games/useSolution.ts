"use client";
import { useEffect, useRef, useState } from "react";
import { useAction } from "@/lib/useAction";

const PAUSE = 400; // ms

/**
 * For puzzles where a move is the whole solution so far. The board reacts at once and saving happens behind it,
 * one request at a time. If the player is faster than the network, only the newest version is sent next.
 */
export function useSolution<T>(saved: T, move: (move: unknown) => Promise<void>) {
  const [solution, setSolution] = useState(saved);
  const { error, run } = useAction();
  const queue = useRef<{ next: T | null; sending: boolean; timer: number }>({ next: null, sending: false, timer: 0 });

  async function send() {
    const q = queue.current;
    clearTimeout(q.timer);
    if (q.sending) return;
    q.sending = true;
    while (q.next !== null) {
      const sending: T = q.next;
      q.next = null;
      await run(() => move(sending));
    }
    q.sending = false;
  }

  /** With `later`, saving waits for a short pause, which keeps the network out of a quick drag. */
  function save(next: T, later = false) {
    setSolution(next);
    const q = queue.current;
    q.next = next;
    clearTimeout(q.timer);
    if (later) q.timer = window.setTimeout(send, PAUSE);
    else void send();
  }

  // Closing the game doesn't lose what was still waiting
  const flush = useRef(send);
  useEffect(() => void (flush.current = send));
  useEffect(() => () => void flush.current(), []);

  return { solution, save, error };
}
