"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { RULES } from "@/lib/rules";
import { useAction } from "@/lib/useAction";
import { Modal } from "./Modal";

export function PasswordModal({ onClose }: { onClose: () => void }) {
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (await run(() => api("POST", "auth/password", form))) setDone(true);
  }

  return (
    <Modal title="Change password" onClose={onClose}>
      {done ? (
        <>
          <p role="status">Password changed. Any other devices have been logged out.</p>
          <div className="actions">
            <button className="btn primary" onClick={onClose}>Done</button>
          </div>
        </>
      ) : (
        <form onSubmit={submit} className="stack">
          <label className="field">
            Current password
            <input name="current" type="password" required autoComplete="current-password" />
          </label>
          <label className="field">
            New password
            <input
              name="next"
              type="password"
              required
              autoComplete="new-password"
              minLength={RULES.passwordMin}
              maxLength={RULES.passwordMax}
            />
            <small>At least {RULES.passwordMin} characters</small>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="actions">
            <button className="btn primary" disabled={busy}>Change password</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
