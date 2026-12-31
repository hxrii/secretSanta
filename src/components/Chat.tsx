"use client";
import { ArrowDown, ArrowUp, LoaderCircle, MessageCircle, Trash2 } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { RULES } from "@/lib/rules";
import type { ChatMessage, SessionUser } from "@/lib/types";
import { useAction } from "@/lib/useAction";
import { useMounted } from "@/lib/useMounted";
import { Avatar } from "./Avatar";
import { ConfirmModal } from "./ConfirmModal";
import { Presence } from "./Presence";

type Props = { messages: ChatMessage[]; typing: boolean; user: SessionUser; onSent: () => Promise<void>; canClear?: boolean };

const TYPING_EVERY = 3000;
const SAME_BREATH = 5 * 60_000; // messages this close together share one name and avatar

export function Chat({ messages, typing, user, onSent, canClear = false }: Props) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState<{ body: string; after: number } | null>(null);
  const [behind, setBehind] = useState(false);
  const [clearing, setClearing] = useState(false);
  const { busy, error, run } = useAction();
  const list = useRef<HTMLOListElement>(null);
  const atBottom = useRef(true);
  const toldAt = useRef(0);
  const mounted = useMounted();
  const lastId = messages.at(-1)?.id ?? 0;
  const [firstSeen] = useState(lastId); // only later messages animate in

  function toEnd(smooth: boolean) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: smooth && !calm ? "smooth" : "instant" });
  }

  // Follow new messages, unless the reader has scrolled up to older ones.
  useEffect(() => {
    if (lastId === 0) {
      // Empty, perhaps because Santa has just cleared it
      atBottom.current = true;
      setBehind(false);
    } else if (atBottom.current) toEnd(lastId > firstSeen);
    else setBehind(true);
  }, [lastId, firstSeen, mounted]);
  useEffect(() => {
    if (atBottom.current) toEnd(true);
  }, [typing, sending]);

  // Stay at the end when the list itself changes size, for example when a countdown appears above it.
  useEffect(() => {
    const watcher = new ResizeObserver(() => atBottom.current && toEnd(false));
    watcher.observe(list.current!);
    return () => watcher.disconnect();
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    atBottom.current = true;
    setText("");
    toldAt.current = 0;
    setSending({ body, after: lastId });
    const sent = await run(async () => {
      await api("POST", "chat", { body });
      await onSent();
    });
    setSending(null);
    if (!sent) setText((now) => now || body); // hand the words back rather than lose them
  }

  async function clear() {
    await api("DELETE", "admin/chat");
    await onSent();
  }

  function type(value: string) {
    setText(value);
    if (!value.trim() || Date.now() - toldAt.current < TYPING_EVERY) return;
    toldAt.current = Date.now();
    void api("POST", "chat/typing").catch(() => {}); // a nicety, never worth an error
  }

  const arrived = sending && messages.some((m) => m.id > sending.after && m.userId === user.id);

  return (
    <section className="panel chat">
      <header className="chat-head">
        <h2>Fireside chat</h2>
        {canClear && messages.length > 0 ? (
          <button className="clear-chat" onClick={() => setClearing(true)}><Trash2 aria-hidden="true" /> Clear chat</button>
        ) : (
          <span className="muted">Everyone can read along</span>
        )}
      </header>
      <div className="chat-scroll">
        <ol
          ref={list}
          tabIndex={0}
          aria-label="Messages"
          aria-live="polite"
          onScroll={(e) => {
            const el = e.currentTarget;
            atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
            if (atBottom.current) setBehind(false);
          }}
        >
          {messages.length === 0 && !sending && (
            <li className="blank">
              <MessageCircle aria-hidden="true" />
              <strong>It&apos;s quiet by the fire</strong>
              <span>Say hello and get things started.</span>
            </li>
          )}
          {mounted && messages.map((m, i) => (
            <Message key={m.id} message={m} mine={m.userId === user.id} fresh={m.id > firstSeen} newDay={isNewDay(m, messages[i - 1])} joined={isJoined(m, messages[i - 1])} />
          ))}
          {sending && !arrived && (
            <li className="msg mine fresh pending">
              <div className="msg-main">
                <p className="msg-body">{sending.body}</p>
                <p className="msg-status">Sending…</p>
              </div>
            </li>
          )}
          {typing && (
            <li className="typing">
              <span className="dots" aria-hidden="true"><i /><i /><i /></span>
              Someone is typing
            </li>
          )}
        </ol>
        {behind && (
          <button className="jump" onClick={() => toEnd(true)}>
            <ArrowDown aria-hidden="true" /> New messages
          </button>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form onSubmit={send} className="composer">
        <input
          value={text}
          onChange={(e) => type(e.target.value)}
          maxLength={RULES.messageMax}
          placeholder="Write a message"
          aria-label="Message"
          autoComplete="off"
        />
        <button className="send" disabled={busy || !text.trim()} aria-label="Send">
          {busy ? <LoaderCircle className="spin" /> : <ArrowUp />}
        </button>
      </form>
      <Presence>{clearing && (
        <ConfirmModal title="Clear the chat?" confirmLabel="Clear chat" onConfirm={clear} onClose={() => setClearing(false)}>
          Every message disappears for everyone. This can&apos;t be undone.
        </ConfirmModal>
      )}</Presence>
    </section>
  );
}

type MessageProps = { message: ChatMessage; mine: boolean; fresh: boolean; newDay: boolean; joined: boolean };

const Message = memo(function Message({ message: m, mine, fresh, newDay, joined }: MessageProps) {
  const looks = ["msg", m.isSanta && "from-santa", mine && "mine", fresh && "fresh", joined && !newDay && "joined"];
  return (
    <>
      {newDay && <li className="day">{formatDay(m.createdAt)}</li>}
      <li className={looks.filter(Boolean).join(" ")}>
        {!mine && <Avatar name={m.username} avatar={m.avatar} santa={m.isSanta} />}
        <div className="msg-main">
          <p className="msg-meta">
            <strong>{mine ? "You" : m.username}</strong>
            <time dateTime={m.createdAt}>{formatTime(m.createdAt)}</time>
          </p>
          <p className="msg-body" title={new Date(m.createdAt).toLocaleString()}>{m.body}</p>
        </div>
      </li>
    </>
  );
}, (a, b) => a.message.id === b.message.id && a.message.avatar === b.message.avatar && a.mine === b.mine && a.newDay === b.newDay && a.joined === b.joined);

const isNewDay = (m: ChatMessage, before?: ChatMessage) =>
  !before || new Date(m.createdAt).toDateString() !== new Date(before.createdAt).toDateString();

const isJoined = (m: ChatMessage, before?: ChatMessage) =>
  before !== undefined && before.username === m.username && before.isSanta === m.isSanta &&
  Date.parse(m.createdAt) - Date.parse(before.createdAt) < SAME_BREATH;

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function formatDay(iso: string) {
  const date = new Date(iso);
  if (date.toDateString() === new Date().toDateString()) return "Today";
  return date.toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" });
}
