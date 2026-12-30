"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { useAction } from "@/lib/useAction";
import { AppShell } from "./AppShell";
import { CredentialFields } from "./CredentialFields";

export function LoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [entering, setEntering] = useState(false);
  const { busy, error, run } = useAction();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (!(await run(() => api("POST", `auth/${mode}`, form)))) return;
    setEntering(true); // fades out while the home screen loads
    router.refresh();
  }

  return (
    <AppShell>
      <main className="login" data-leaving={entering}>
        <h1 className="logo big">Secret Santa</h1>
        <section className="panel">
          <div className="tabs" data-mode={mode}>
            <button aria-pressed={mode === "login"} onClick={() => setMode("login")}>Log in</button>
            <button aria-pressed={mode === "signup"} onClick={() => setMode("signup")}>Sign up</button>
          </div>
          <form key={mode} onSubmit={submit} className="stack swap">
            <CredentialFields isNew={mode === "signup"} />
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary wide" disabled={busy || entering}>
              {mode === "login" ? "Log in" : "Join Secret Santa"}
            </button>
          </form>
        </section>
      </main>
    </AppShell>
  );
}
