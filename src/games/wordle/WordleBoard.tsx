"use client";
import { CornerDownLeft, Delete } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAction } from "@/lib/useAction";
import type { BoardProps } from "../types";
import { MAX_GUESSES, WORD_LENGTH, type Mark, type WordleView } from "./marks";

const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const SAY: Record<Mark, string> = { correct: "right place", present: "wrong place", absent: "not in the word" };

export function WordleBoard({ round, view, finished, place, move }: BoardProps<WordleView>) {
  const { busy, error, run } = useAction();
  const play = useRef<HTMLDivElement>(null);

  useEffect(() => play.current?.focus({ preventScroll: true }), []); // ready to type straight away

  // What is being typed belongs to one turn, so it disappears by itself once that turn is over.
  const turn = `${round}-${view.rows.length}`;
  const [typed, setTyped] = useState({ turn, word: "" });
  const [refused, setRefused] = useState("");
  const word = typed.turn === turn ? typed.word : "";

  // Rows that were there when the page opened stay still; only new ones turn over.
  const [first] = useState({ round, rows: view.rows.length });
  const isNew = (row: number) => round !== first.round || row >= first.rows;

  const marks = new Map<string, Mark>();
  for (const row of view.rows) {
    row.marks.forEach((mark, i) => {
      const best = marks.get(row.word[i]);
      if (best !== "correct" && !(best === "present" && mark === "absent")) marks.set(row.word[i], mark);
    });
  }

  function press(key: string) {
    if (busy || finished) return;
    if (key === "Enter") return void submit();
    if (key === "Backspace") setTyped({ turn, word: word.slice(0, -1) });
    else if (/^[a-z]$/i.test(key) && word.length < WORD_LENGTH) setTyped({ turn, word: word + key.toLowerCase() });
  }

  async function submit() {
    if (word.length < WORD_LENGTH) return;
    if (!(await run(() => move(word)))) setRefused(word);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Enter on a focused letter button presses that button instead.
    if (e.key === "Enter" && e.target !== play.current) return;
    if (e.key === "Backspace" || e.key === "Enter") e.preventDefault();
    press(e.key);
  }

  // Clicking a letter keeps the focus on the board, so typing and clicking can be mixed.
  const keyProps = (key: string) => ({
    type: "button" as const,
    onMouseDown: (e: React.MouseEvent) => {
      e.preventDefault();
      play.current?.focus({ preventScroll: true });
    },
    onClick: () => press(key),
  });

  return (
    <div
      ref={play}
      className="wordle-play"
      role="group"
      aria-label="Word game. Type a word, then press Enter."
      tabIndex={finished ? undefined : 0}
      onKeyDown={onKeyDown}
    >
      <ol className="tiles" key={round}>
        {Array.from({ length: MAX_GUESSES }, (_, r) => {
          const row = view.rows[r];
          const letters = row?.word ?? (r === view.rows.length ? word : "");
          return (
            <li key={r} data-new={row && isNew(r)} data-refused={!row && !!word && word === refused}>
              {letters && (
                <span className="sr-only">
                  {row ? row.marks.map((m, i) => `${row.word[i]}, ${SAY[m]}`).join("; ") : letters}
                </span>
              )}
              {Array.from({ length: WORD_LENGTH }, (_, i) => (
                <b key={i} aria-hidden="true" data-mark={row?.marks[i]} data-filled={!!letters[i]} style={{ "--i": i } as React.CSSProperties}>
                  {letters[i]}
                </b>
              ))}
            </li>
          );
        })}
      </ol>
      <p className="wordle-note" role="status">
        {finished ? (
          place > 0 ? (
            <>Solved in {view.rows.length}. You are <strong>number {place}</strong> on the board.</>
          ) : (
            <>The word was <strong className="answer">{view.answer}</strong>. Another one is on its way.</>
          )
        ) : error && word === refused ? (
          <span className="error">{error}</span>
        ) : (
          "Six tries. Type, or tap the letters."
        )}
      </p>
      {!finished && (
        <div className="keys">
          {KEYS.map((row, r) => (
            <div key={row}>
              {r === 2 && (
                <button {...keyProps("Enter")} className="wide" aria-label="Guess" disabled={busy || word.length < WORD_LENGTH}>
                  <CornerDownLeft />
                </button>
              )}
              {[...row].map((k) => {
                const mark = marks.get(k);
                return (
                  <button {...keyProps(k)} key={k} data-mark={mark} aria-label={mark ? `${k}, ${SAY[mark]}` : k}>
                    {k}
                  </button>
                );
              })}
              {r === 2 && (
                <button {...keyProps("Backspace")} className="wide" aria-label="Delete letter">
                  <Delete />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
