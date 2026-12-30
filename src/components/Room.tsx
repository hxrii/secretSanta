"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Option } from "@/lib/options";
import type { startRoom } from "@/lib/room";

type RunningRoom = NonNullable<Awaited<ReturnType<typeof startRoom>>>;

const HuesContext = createContext<(hues: string[] | null) => void>(() => {});

/** Lets a page colour the room with the member's picks. */
export function useRoomHues(options: Option[]) {
  const setHues = useContext(HuesContext);
  const key = options.map((o) => o.hue).join(" ");
  useEffect(() => setHues(key ? key.split(" ") : []), [key, setHues]);
  useEffect(() => () => setHues(null), [setHues]);
}

/** The 3D room, with the whole app on the laptop's screen. Lives in the layout, so it is built only once. */
export function Room({ children }: { children: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<RunningRoom | null>(null);
  const [hues, setHues] = useState<string[] | null>(null); // null until a member's picks are known
  const greeted = useRef(false);

  // Loaded after the page is usable, because the 3D library is the largest script here.
  useEffect(() => {
    let gone = false;
    let started: RunningRoom | null = null;
    import("@/lib/room")
      .then(async ({ startRoom }) => {
        if (gone) return;
        started = await startRoom(host.current!, screen.current!, () => gone);
        setRoom(started);
      })
      .catch((err) => console.warn("3D room skipped. It needs graphics acceleration.", err));
    return () => {
      gone = true;
      started?.stop();
      setRoom(null);
    };
  }, []);

  useEffect(() => {
    room?.setHues(hues ?? [], greeted.current);
    greeted.current = Boolean(room && hues);
  }, [room, hues]);

  const glow = (hues ?? []).slice(-4).map((hue, i) => {
    const corner = ["12% 0%", "95% 12%", "85% 100%", "5% 95%"][i];
    return `radial-gradient(60% 65% at ${corner}, color-mix(in srgb, ${hue} 30%, transparent), transparent)`;
  });

  return (
    <HuesContext value={setHues}>
      <div ref={host} className="room" aria-hidden="true" />
      <div className="stage">
        <div ref={screen} className="laptop">
          <div className="screen" style={{ backgroundImage: glow.join(",") || undefined }}>{children}</div>
        </div>
      </div>
    </HuesContext>
  );
}
