"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { useAction } from "@/lib/useAction";
import { CredentialFields } from "./CredentialFields";

export function AddMember({ onAdded }: { onAdded: () => Promise<void> }) {
  const [added, setAdded] = useState("");
  const { busy, error, run } = useAction();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setAdded("");
    const ok = await run(() => api("POST", "admin/members", values));
    if (!ok) return;
    form.reset();
    setAdded(String(values.username));
    await onAdded();
  }

  return (
    <section className="panel">
      <h2>Add a member</h2>
      <form onSubmit={submit} className="inline-form">
        <CredentialFields isNew own={false} />
        <button className="btn primary" disabled={busy}>Add member</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {added && <p role="status" className="muted">{added} is on the list. Send them their password; they can change it after logging in.</p>}
    </section>
  );
}
