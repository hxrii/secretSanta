"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { RULES } from "@/lib/rules";
import type { Timer } from "@/lib/types";
import { useAction } from "@/lib/useAction";
import { Countdown } from "./Countdown";

/** Santa's view of the countdown, with controls to start or remove it. */
export function TimerPanel({ timer, onChange }: { timer: Timer | null; onChange: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const { busy, error, run } = useAction();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void run(async () => {
      // The input holds Santa's local time; send it as an exact moment for every timezone.
      const endsAt = new Date(String(form.get("endsAt"))).toISOString();
      await api("PUT", "admin/timer", { label: form.get("label"), endsAt });
      await onChange();
      setEditing(false);
    });
  }
  const remove = () =>
    run(async () => {
      await api("DELETE", "admin/timer");
      await onChange();
    });

  return (
    <section className="panel timer">
      <h2>Countdown</h2>
      {editing ? (
        <form onSubmit={submit} className="stack swap">
          <label className="field">
            Counting down to
            <input name="label" required maxLength={RULES.timerLabelMax} placeholder="Gift exchange" defaultValue={timer?.label} />
          </label>
          <label className="field">
            Date and time
            <input name="endsAt" type="datetime-local" required />
          </label>
          <div className="actions">
            <button type="button" className="btn quiet" onClick={() => setEditing(false)}>Cancel</button>
            <button className="btn primary small" disabled={busy}>Start countdown</button>
          </div>
        </form>
      ) : (
        <>
          <Countdown timer={timer}>
            <button className="btn primary small" onClick={() => setEditing(true)}>Set a countdown</button>
          </Countdown>
          {timer && (
            <div className="actions">
              <button className="btn quiet small" disabled={busy} onClick={remove}>Remove</button>
              <button className="btn quiet small" onClick={() => setEditing(true)}>Change countdown</button>
            </div>
          )}
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
