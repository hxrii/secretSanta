"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./client";
import type { GameState } from "./types";

const POLL_MS = 4000;

/**
 * Keeps the screen in sync by refetching every few seconds. Polling (not websockets)
 * is what lets the app run on plain serverless hosting. It pauses in hidden tabs.
 */
export function useGame<S extends GameState>(initial: S) {
  const [state, setState] = useState(initial);
  const [offline, setOffline] = useState(false);
  const started = useRef(0);
  const applied = useRef(0);

  const refresh = useCallback(async () => {
    const turn = ++started.current;
    try {
      const next = await api<S>("GET", "state");
      setOffline(false);
      // Ignore a slow, older response that lands after a newer one.
      if (turn > applied.current) {
        applied.current = turn;
        // Nothing new is the usual answer, and then nothing needs to be drawn again.
        setState((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
      }
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) void refresh();
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  return { state, refresh, offline };
}
