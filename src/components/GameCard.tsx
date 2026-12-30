"use client";
import { ArrowLeft, ChevronRight, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { GAMES } from "@/games/boards";
import type { GameId, GameRound, Games, GameViews, Leader } from "@/games/types";
import { api } from "@/lib/client";
import { Avatar } from "./Avatar";

const cardId = (id: GameId) => `game-${id}`;

/** A small card per game. New games show up here by themselves. */
export function GameCards({ games, userId, onOpen }: { games: Games; userId: number; onOpen: (id: GameId) => void }) {
  return (
    <div className="game-cards">
      {(Object.keys(GAMES) as GameId[]).map((id) => (
        <GameCard key={id} id={id} game={games[id]} userId={userId} onOpen={() => onOpen(id)} />
      ))}
    </div>
  );
}

function GameCard<K extends GameId>({ id, game, userId, onOpen }: { id: K; game: GameRound<GameViews[K]>; userId: number; onOpen: () => void }) {
  const { title, Icon, progress } = GAMES[id];
  const place = placeOf(game.leaders, userId);
  const status = !game.finished ? progress(game.view) : place ? `Done. You are number ${place}` : "Done for this round";
  return (
    <button id={cardId(id)} className="panel game-card" onClick={onOpen}>
      <span className="game-icon"><Icon aria-hidden="true" /></span>
      <span className="game-name">
        <strong>{title}</strong>
        <small>{status}</small>
      </span>
      <span className="game-facts">
        <small>{game.leaders.length ? <><Trophy aria-label="In the lead:" /> {game.leaders[0].username}</> : "No winner yet"}</small>
        <TimeLeft endsAt={game.endsAt} />
      </span>
      <ChevronRight aria-hidden="true" />
    </button>
  );
}

type ScreenProps<K extends GameId> = {
  id: K;
  game: GameRound<GameViews[K]>;
  userId: number;
  refresh: () => Promise<void>;
  onClose: () => void;
};

/** One game over the whole tablet screen: title, time left, the game's own board, and its leaderboard. */
export function GameScreen<K extends GameId>({ id, game, userId, refresh, onClose }: ScreenProps<K>) {
  const { title, score, Board } = GAMES[id];

  useEffect(() => {
    // Afterwards, go back to the card that opened the game
    return () => void requestAnimationFrame(() => document.getElementById(cardId(id))?.focus());
  }, [id]);

  // On the window, because a finished board no longer holds the focus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  async function move(value: unknown) {
    try {
      await api("POST", `games/${id}`, { round: game.round, move: value });
    } finally {
      await refresh(); // also after a refusal, which may mean that a new round has begun
    }
  }

  return (
    <main className={`game-screen ${id}`} aria-label={title}>
      <header className="game-head">
        <button className="btn quiet small" onClick={onClose}><ArrowLeft aria-hidden="true" /> Back</button>
        <h1>{title}</h1>
        <TimeLeft endsAt={game.endsAt} />
      </header>
      <div className="game-parts">
        <Board round={game.round} view={game.view} finished={game.finished} place={placeOf(game.leaders, userId)} move={move} />
        <Leaderboard leaders={game.leaders} userId={userId} score={score} />
      </div>
    </main>
  );
}

/** Place on the leaderboard, or 0. */
const placeOf = (leaders: Leader[], userId: number) => leaders.findIndex((l) => l.id === userId) + 1;

function Leaderboard({ leaders, userId, score }: { leaders: Leader[]; userId: number; score: (n: number) => string }) {
  return (
    <section className="panel leaders">
      <h2>Leaderboard</h2>
      {leaders.length === 0 ? (
        <div className="blank">
          <Trophy aria-hidden="true" />
          <strong>Nobody yet</strong>
          <span>The top spot is still free.</span>
        </div>
      ) : (
        <ol tabIndex={0} aria-label="Leaderboard">
          {leaders.map((l, i) => (
            <li key={l.id} data-you={l.id === userId}>
              <i>{i + 1}</i>
              <Avatar name={l.username} avatar={l.avatar} />
              <div>
                <strong>{l.username}</strong>
                <small>{score(l.score)}, {duration(l.seconds)}</small>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function duration(seconds: number) {
  const m = Math.floor(seconds / 60);
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return m ? `${m}m ${seconds % 60}s` : `${seconds}s`;
}

/** Time until the game and its leaderboard start over. */
function TimeLeft({ endsAt }: { endsAt: string }) {
  // Empty until mounted, so the server and browser never disagree about the time.
  const [left, setLeft] = useState("");
  useEffect(() => {
    const tick = () => setLeft(timeLeft(Date.parse(endsAt) - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return <span className="muted time-left">{left}</span>;
}

function timeLeft(ms: number) {
  if (ms <= 0) return "New round coming up";
  if (ms < 60_000) return `Resets in ${Math.ceil(ms / 1000)}s`;
  const mins = Math.floor(ms / 60_000);
  return `Resets in ${mins >= 60 ? `${Math.floor(mins / 60)}h ` : ""}${mins % 60}m`;
}
