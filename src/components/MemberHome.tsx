"use client";
import { useState } from "react";
import type { GameId } from "@/games/types";
import { api } from "@/lib/client";
import { huesFor } from "@/lib/options";
import type { MemberState } from "@/lib/types";
import { useGame } from "@/lib/useGame";
import { AppShell } from "./AppShell";
import { Chat } from "./Chat";
import { Countdown } from "./Countdown";
import { GameCards, GameScreen } from "./GameCard";
import { GiftBox } from "./GiftBox";
import { PickButton } from "./PickButton";
import type { PickKind } from "./PickChips";
import { PickerModal } from "./PickerModal";
import { Presence } from "./Presence";
import { Quests, questsFor } from "./Quests";
import { useRoomHues } from "./Room";
import { TabBar, useTabs } from "./Tabs";
import { TopBar } from "./TopBar";

export function MemberHome({ initial }: { initial: MemberState }) {
  const { state, refresh, offline } = useGame(initial);
  // While the picker is open, `draft` drives the theme so picks preview live.
  const [editing, setEditing] = useState<PickKind | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [playing, setPlaying] = useState<GameId | null>(null);
  const tabs = useTabs(state.messages, state.user.id);
  const saved = { interests: state.interests, colours: state.colours };
  const shown = editing ? { ...saved, [editing]: draft } : saved;

  useRoomHues(huesFor(shown.interests, shown.colours));

  function edit(kind: PickKind) {
    setDraft(state[kind]);
    setEditing(kind);
  }
  async function save() {
    await api("PUT", "profile", shown);
    await refresh();
    setEditing(null);
  }

  return (
    <AppShell className="home" interests={shown.interests} colours={shown.colours}>
      {playing && (
        <GameScreen id={playing} game={state.games[playing]} userId={state.user.id} refresh={refresh} onClose={() => setPlaying(null)} />
      )}
      {/* Hidden rather than removed during a game, so a half-written chat message survives */}
      <div className="home-view" hidden={playing !== null}>
        <TopBar user={state.user} rank={questsFor(state).rank} offline={offline} />
        <main className="board with-lights" data-tab={tabs.tab}>
          <Quests state={state} />
          <div className="column main">
            <GiftBox giftee={state.giftee} onOpened={refresh} />
            <div className="picks">
              <PickButton kind="interests" picked={state.interests} onClick={() => edit("interests")} />
              <PickButton kind="colours" picked={state.colours} onClick={() => edit("colours")} />
            </div>
            <GameCards games={state.games} userId={state.user.id} onOpen={setPlaying} />
          </div>
          <div className="column side">
            <section className="panel timer">
              <h2>Countdown</h2>
              <Countdown timer={state.timer} />
            </section>
            <Chat messages={state.messages} typing={state.typing} user={state.user} onSent={refresh} />
          </div>
        </main>
        <TabBar {...tabs} />
      </div>
      <Presence>
        {editing && (
          <PickerModal
            kind={editing}
            picked={draft}
            onChange={setDraft}
            onSave={save}
            onClose={() => setEditing(null)}
          />
        )}
      </Presence>
    </AppShell>
  );
}
