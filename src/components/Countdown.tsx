"use client";
import { CalendarClock } from "lucide-react";
import { useEffect, useState } from "react";
import type { Timer } from "@/lib/types";

/** `children` is an optional action, shown when there is no countdown yet. */
export function Countdown({ timer, children }: { timer: Timer | null; children?: React.ReactNode }) {
  // Null until mounted, so the server and browser never disagree about the time.
  const [now, setNow] = useState<number | null>(null);
  const running = timer !== null;
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);

  if (!timer) {
    return (
      <div className="blank row">
        <CalendarClock aria-hidden="true" />
        <div>
          <strong>No date set yet</strong>
          <span>{children ? "Give everyone something to look forward to." : "Santa will start the countdown here."}</span>
        </div>
        {children}
      </div>
    );
  }

  const end = Date.parse(timer.endsAt);
  const left = now === null ? null : Math.max(0, Math.floor((end - now) / 1000));
  if (left === 0) return <p className="time-up"><span>{timer.label}</span> It&apos;s time!</p>;

  const parts: [string, number | null][] = [
    ["days", left && Math.floor(left / 86400)],
    ["hours", left && Math.floor(left / 3600) % 24],
    ["mins", left && Math.floor(left / 60) % 60],
    ["secs", left && left % 60],
  ];
  const start = timer.startedAt ? Date.parse(timer.startedAt) : null;
  const done = start !== null && now !== null ? Math.min(1, Math.max(0, (now - start) / (end - start))) : null;
  return (
    <div role="timer" aria-label={`Countdown to ${timer.label}`}>
      <p className="timer-label">{timer.label}</p>
      <div className="clock">
        {parts.map(([unit, value]) => (
          <div key={unit}>
            <b>{value === null ? "--" : <Digits value={value} />}</b>
            <span>{unit}</span>
          </div>
        ))}
      </div>
      {done !== null && (
        <div className="progress" role="progressbar" aria-label="Time passed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(done * 100)}>
          <i style={{ transform: `scaleX(${done.toFixed(4)})` }} />
        </div>
      )}
    </div>
  );
}

/** Each digit slides in when it changes; the others stay still. */
function Digits({ value }: { value: number }) {
  return [...String(value).padStart(2, "0")].map((d, i) => <span key={`${i}${d}`} className="digit">{d}</span>);
}
