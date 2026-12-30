import { AppShell } from "@/components/AppShell";
import { LoginScreen } from "@/components/LoginScreen";
import { MemberHome } from "@/components/MemberHome";
import { SantaHome } from "@/components/SantaHome";
import { ConfigError, getDb } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { loadState } from "@/lib/state";
import type { GameState } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Page() {
  let state: GameState | null = null;
  try {
    await getDb(); // surfaces missing settings before anyone tries to log in
    const user = await currentUser();
    state = user && (await loadState(user));
  } catch (err) {
    if (!(err instanceof ConfigError)) throw err;
    return <SetupNeeded message={err.message} />;
  }
  if (!state) return <LoginScreen />;
  return state.kind === "santa" ? <SantaHome initial={state} /> : <MemberHome initial={state} />;
}

function SetupNeeded({ message }: { message: string }) {
  return (
    <AppShell><main className="login">
      <section className="panel">
        <h1>Almost ready</h1>
        <p>{message}</p>
      </section>
    </main></AppShell>
  );
}
