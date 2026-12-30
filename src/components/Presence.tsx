"use client";
import { createContext, useContext, useEffect, useState } from "react";

const LEAVE_MS = 200;
const LeavingContext = createContext(false);
export const useLeaving = () => useContext(LeavingContext);

/** Keeps its child on screen for a moment after it is taken away, so it can animate out. */
export function Presence({ children }: { children: React.ReactNode }) {
  const [shown, setShown] = useState<React.ReactNode>(null);
  const present = Boolean(children);
  if (present && shown !== children) setShown(children);
  useEffect(() => {
    if (present) return;
    const id = setTimeout(() => setShown(null), LEAVE_MS);
    return () => clearTimeout(id);
  }, [present]);
  return <LeavingContext value={!present}>{present ? children : shown}</LeavingContext>;
}
