"use client";
import { useMemo } from "react";
import { huesFor } from "@/lib/options";
import { buildTheme } from "@/lib/theme";

const NONE: string[] = [];
type Props = { interests?: string[]; colours?: string[]; className?: string; children: React.ReactNode };

/** The root of everything on the laptop's screen. It holds the theme, which all other styles read. */
export function AppShell({ interests = NONE, colours = NONE, className = "", children }: Props) {
  const key = `${colours}|${interests}`;
  const theme = useMemo(() => {
    const [c, i] = key.split("|").map((ids) => ids.split(","));
    return buildTheme(huesFor([], c).map((o) => o.hue), huesFor(i, []).map((o) => o.hue));
  }, [key]);
  return (
    <div className={`app ${className}`} style={theme as React.CSSProperties}>
      <div className="aura" aria-hidden="true" />
      {children}
    </div>
  );
}
