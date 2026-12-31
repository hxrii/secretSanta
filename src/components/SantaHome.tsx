"use client";
import type { SantaState } from "@/lib/types";
import { useGame } from "@/lib/useGame";
import { AddMember } from "./AddMember";
import { AppShell } from "./AppShell";
import { Chat } from "./Chat";
import { MemberList } from "./MemberList";
import { TabBar, useTabs } from "./Tabs";
import { TimerPanel } from "./TimerPanel";
import { TopBar } from "./TopBar";

export function SantaHome({ initial }: { initial: SantaState }) {
  const { state, refresh, offline } = useGame(initial);
  const tabs = useTabs(state.messages, state.user.id);
  return (
    <AppShell className="home">
      <TopBar user={state.user} rank="Secret Santa master" offline={offline} />
      <main className="board" data-tab={tabs.tab}>
        <div className="column main">
          <MemberList members={state.members} drawCount={state.drawCount} onChange={refresh} />
          <AddMember onAdded={refresh} />
        </div>
        <div className="column side">
          <TimerPanel timer={state.timer} onChange={refresh} />
          <Chat messages={state.messages} typing={state.typing} user={state.user} onSent={refresh} canClear />
        </div>
      </main>
      <TabBar {...tabs} />
    </AppShell>
  );
}
